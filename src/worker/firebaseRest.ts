import {
  base64UrlToBytes,
  bytesToBase64Url,
  type CanonicalEbookRecord,
  isValidGatedObjectPath,
} from './edgeCrypto';

export class WorkerBackendIamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkerBackendIamError';
  }
}

export interface ContentAccessDoc {
  tokenHash: string;
  email: string;
  expiresAtMs: number;
}

export interface ResourceDoc {
  id: string;
  title?: string;
  fileName?: string;
  sealedFileUrl?: string;
  isGated?: boolean;
  published?: boolean;
}

export interface ArticleDoc {
  id: string;
  title?: string;
  attachmentName?: string;
  sealedAttachmentUrl?: string;
  isGated?: boolean;
  published?: boolean;
}

export interface SiteSettingsDoc {
  unlockDurationDays?: number;
  contactEmail?: string;
  emailSenderName?: string;
  emailSenderAddress?: string;
  notificationEmail?: string;
}

interface ServiceAccountJson {
  project_id?: string;
  private_key?: string;
  client_email?: string;
}

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

// --- Google Public JWK cache for Firebase ID Token verification ---
let cachedJwkSet: { keys: JsonWebKeyWithKid[]; expiresAtMs: number } | null = null;
interface JsonWebKeyWithKid extends JsonWebKey {
  kid?: string;
}

async function getFirebasePublicJwks(): Promise<JsonWebKeyWithKid[]> {
  const now = Date.now();
  if (cachedJwkSet && cachedJwkSet.expiresAtMs > now) {
    return cachedJwkSet.keys;
  }

  const resp = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public keys (HTTP ${resp.status}).`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const ttlSec = maxAgeMatch ? Math.min(3600, Math.max(60, Number(maxAgeMatch[1]))) : 300;
  const data = (await resp.json()) as { keys?: JsonWebKeyWithKid[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwkSet = { keys, expiresAtMs: now + ttlSec * 1000 };
  return keys;
}

export async function verifyFirebaseIdTokenEdge(
  idToken: string,
  projectId: string,
  adminEmail: string
): Promise<{ uid: string; email: string } | null> {
  if (!idToken || !projectId) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const header = JSON.parse(decoder.decode(base64UrlToBytes(headerB64))) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const payload = JSON.parse(decoder.decode(base64UrlToBytes(payloadB64))) as {
      aud?: string;
      iss?: string;
      exp?: number;
      iat?: number;
      sub?: string;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    if (!payload.email_verified || !payload.email) return null;
    if (payload.email.toLowerCase() !== adminEmail.toLowerCase()) return null;

    const keys = await getFirebasePublicJwks();
    const matchingKey = keys.find((k) => k.kid === header.kid);
    if (!matchingKey) return null;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const verified = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      toArrayBuffer(base64UrlToBytes(sigB64)),
      encoder.encode(`${headerB64}.${payloadB64}`)
    );
    if (!verified) return null;

    return { uid: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

// --- Google Service Account OAuth2 Token Minting ---
let cachedAccessToken: { token: string; clientEmail: string; expiresAtMs: number } | null = null;

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function parseServiceAccount(
  rawJson: string | undefined,
  expectedProjectId: string
): Required<ServiceAccountJson> {
  const trimmed = (rawJson || '').trim();
  if (!trimmed) {
    throw new WorkerBackendIamError(
      'Server-side Firebase Admin access is not configured. Set GOOGLE_APPLICATION_CREDENTIALS_JSON in Cloudflare Worker secrets.'
    );
  }
  let parsed: ServiceAccountJson;
  try {
    parsed = JSON.parse(trimmed) as ServiceAccountJson;
  } catch {
    throw new WorkerBackendIamError(
      'GOOGLE_APPLICATION_CREDENTIALS_JSON is not valid JSON in Cloudflare Worker secrets.'
    );
  }
  if (!parsed.private_key || !parsed.client_email) {
    throw new WorkerBackendIamError(
      'GOOGLE_APPLICATION_CREDENTIALS_JSON is missing private_key or client_email.'
    );
  }
  if (expectedProjectId && parsed.project_id && parsed.project_id !== expectedProjectId) {
    throw new WorkerBackendIamError(
      'GOOGLE_APPLICATION_CREDENTIALS_JSON project_id does not match firebase-applet-config.json projectId.'
    );
  }
  return {
    project_id: parsed.project_id || expectedProjectId,
    private_key: parsed.private_key,
    client_email: parsed.client_email,
  };
}

async function getGoogleAccessToken(
  credsJson: string | undefined,
  projectId: string
): Promise<string> {
  const sa = parseServiceAccount(credsJson, projectId);
  const now = Date.now();
  if (
    cachedAccessToken &&
    cachedAccessToken.clientEmail === sa.client_email &&
    cachedAccessToken.expiresAtMs > now + 60_000
  ) {
    return cachedAccessToken.token;
  }

  const nowSec = Math.floor(now / 1000);
  const headerB64 = bytesToBase64Url(encoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claimB64 = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        iss: sa.client_email,
        scope:
          'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_only',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );

  const signingInput = `${headerB64}.${claimB64}`;
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, encoder.encode(signingInput))
  );
  const assertion = `${signingInput}.${bytesToBase64Url(sig)}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new WorkerBackendIamError(
      `Failed to authenticate Firebase service account (${resp.status}): ${errText.slice(0, 180)}`
    );
  }

  const data = (await resp.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new WorkerBackendIamError('Google OAuth token endpoint did not return an access_token.');
  }

  cachedAccessToken = {
    token: data.access_token,
    clientEmail: sa.client_email,
    expiresAtMs: now + Math.max(300, Number(data.expires_in || 3600)) * 1000,
  };
  return data.access_token;
}

// --- Firestore REST Value Converters ---
function fromFirestoreValue(val: FirestoreValue): unknown {
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in val) return decodeFirestoreFields(val.mapValue.fields);
  return undefined;
}

function decodeFirestoreFields(
  fields: Record<string, FirestoreValue> | undefined
): Record<string, unknown> {
  if (!fields) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'string') return { stringValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    return { mapValue: { fields: encodeFirestoreFields(val as Record<string, unknown>) } };
  }
  return { stringValue: String(val) };
}

function encodeFirestoreFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

export function createWorkerFirebaseClients(config: {
  projectId: string;
  databaseId: string;
  storageBucket: string;
  credentialsJson: string | undefined;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  supabaseEbookBucket: string;
}) {
  const dbName = config.databaseId || '(default)';
  const firestoreRoot = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    config.projectId
  )}/databases/${encodeURIComponent(dbName)}/documents`;

  async function firestoreGetDoc(docPath: string): Promise<Record<string, unknown> | null> {
    const token = await getGoogleAccessToken(config.credentialsJson, config.projectId);
    const resp = await fetch(`${firestoreRoot}/${docPath}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.status === 404) return null;
    if (resp.status === 403 || resp.status === 401) {
      throw new WorkerBackendIamError(
        'Server-side Firebase Admin access is not authorized yet. Ensure the Firebase project has IAM permissions granted for the backend service account.'
      );
    }
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Firestore GET ${docPath} failed (${resp.status}): ${txt.slice(0, 180)}`);
    }
    const json = (await resp.json()) as { fields?: Record<string, FirestoreValue> };
    return decodeFirestoreFields(json.fields);
  }

  async function firestoreSetDoc(
    docPath: string,
    fieldsObj: Record<string, unknown>,
    timestampField?: string
  ): Promise<void> {
    const token = await getGoogleAccessToken(config.credentialsJson, config.projectId);
    const fields = encodeFirestoreFields(fieldsObj);
    if (timestampField) {
      fields[timestampField] = { timestampValue: new Date().toISOString() };
    }
    const resp = await fetch(`${firestoreRoot}/${docPath}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });
    if (resp.status === 403 || resp.status === 401) {
      throw new WorkerBackendIamError(
        'Server-side Firebase Admin access is not authorized yet. Ensure the Firebase project has IAM permissions granted for the backend service account.'
      );
    }
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Firestore SET ${docPath} failed (${resp.status}): ${txt.slice(0, 180)}`);
    }
  }

  async function firestoreAddDoc(
    collectionName: string,
    fieldsObj: Record<string, unknown>,
    timestampField?: string
  ): Promise<string> {
    const token = await getGoogleAccessToken(config.credentialsJson, config.projectId);
    const fields = encodeFirestoreFields(fieldsObj);
    if (timestampField) {
      fields[timestampField] = { timestampValue: new Date().toISOString() };
    }
    const resp = await fetch(`${firestoreRoot}/${encodeURIComponent(collectionName)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });
    if (resp.status === 403 || resp.status === 401) {
      throw new WorkerBackendIamError(
        'Server-side Firebase Admin access is not authorized yet. Ensure the Firebase project has IAM permissions granted for the backend service account.'
      );
    }
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(
        `Firestore CREATE ${collectionName} failed (${resp.status}): ${txt.slice(0, 180)}`
      );
    }
    const created = (await resp.json()) as { name?: string };
    const segments = (created.name || '').split('/');
    return segments[segments.length - 1] || '';
  }

  function getSupabaseConfig() {
    let rawUrl = config.supabaseUrl
      .trim()
      .replace(/^SUPABASE_URL\s*=\s*/i, '')
      .replace(/^["']+|["']+$/g, '')
      .trim();
    const serviceRoleKey = config.supabaseServiceRoleKey
      .trim()
      .replace(/^["']+|["']+$/g, '')
      .trim();
    const bucket = config.supabaseEbookBucket
      .trim()
      .replace(/^["']+|["']+$/g, '')
      .trim();

    if (!rawUrl || !serviceRoleKey || !bucket) {
      throw new WorkerBackendIamError(
        'Supabase private eBook storage is not configured. Check SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_EBOOK_BUCKET in Cloudflare.'
      );
    }

    if (/^postgres(ql)?:\/\//i.test(rawUrl)) {
      throw new WorkerBackendIamError(
        'SUPABASE_URL is currently a PostgreSQL database string. Replace it with your HTTPS Project URL (https://<project-ref>.supabase.co).'
      );
    }

    if (!/^https?:\/\//i.test(rawUrl) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(rawUrl)) {
      rawUrl = `https://${rawUrl}`;
    }

    let baseUrl = '';
    try {
      const parsedUrl = new URL(rawUrl);
      const host = parsedUrl.hostname.toLowerCase();

      if (host === 'supabase.com' || host === 'app.supabase.com') {
        const dashMatch = /^\/dashboard\/project\/([a-z0-9]+)/i.exec(parsedUrl.pathname);
        if (dashMatch?.[1]) {
          baseUrl = `https://${dashMatch[1]}.supabase.co`;
        }
      } else if (/^([a-z0-9-]+)\.storage\.supabase\.co$/i.test(host)) {
        const refMatch = /^([a-z0-9-]+)\.storage\.supabase\.co$/i.exec(host);
        if (refMatch?.[1]) {
          baseUrl = `https://${refMatch[1]}.supabase.co`;
        }
      } else if (/^([a-z0-9-]+)\.supabase\.co$/i.test(host)) {
        baseUrl = `https://${host}`;
      }

      if (!baseUrl) {
        if (
          parsedUrl.protocol !== 'https:' ||
          parsedUrl.username ||
          parsedUrl.password ||
          parsedUrl.search ||
          parsedUrl.hash ||
          (parsedUrl.pathname !== '' && parsedUrl.pathname !== '/')
        ) {
          throw new Error('Invalid Supabase URL');
        }
        baseUrl = parsedUrl.origin;
      }
    } catch {
      throw new WorkerBackendIamError(
        'Supabase eBook storage URL is invalid. Use your Project URL root like https://your-project-ref.supabase.co.'
      );
    }

    return { baseUrl, serviceRoleKey, bucket };
  }

  function buildSupabaseHeaders(serviceRoleKey: string, extra?: Record<string, string>) {
    const headers: Record<string, string> = {
      apikey: serviceRoleKey,
      ...extra,
    };
    if (!serviceRoleKey.startsWith('sb_secret_')) {
      headers.Authorization = `Bearer ${serviceRoleKey}`;
    }
    return headers;
  }

  function supabaseObjectUrl(baseUrl: string, bucket: string, objectPath: string): string {
    const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
    return `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;
  }

  const dataStore = {
    async getEbookConfig(): Promise<CanonicalEbookRecord | null> {
      const data = await firestoreGetDoc('ebooks/student-digital-startup-pack');
      if (!data) return null;
      const rec = data as CanonicalEbookRecord;
      if (rec.title === 'Student Digital Startup Pack') {
        return { ...rec, title: 'Student Digital Starter Pack' };
      }
      return rec;
    },

    async getResourceById(id: string): Promise<ResourceDoc | null> {
      const data = await firestoreGetDoc(`resources/${encodeURIComponent(id)}`);
      if (!data) return null;
      return { id, ...(data as Omit<ResourceDoc, 'id'>) };
    },

    async getArticleById(id: string): Promise<ArticleDoc | null> {
      const data = await firestoreGetDoc(`articles/${encodeURIComponent(id)}`);
      if (!data) return null;
      return { id, ...(data as Omit<ArticleDoc, 'id'>) };
    },

    async getSiteSettings(scope: 'public' | 'private'): Promise<SiteSettingsDoc | null> {
      const data = await firestoreGetDoc(`siteSettings/${scope}`);
      return data ? (data as SiteSettingsDoc) : null;
    },

    async getContentAccess(tokenHash: string): Promise<ContentAccessDoc | null> {
      const data = await firestoreGetDoc(`contentAccess/${encodeURIComponent(tokenHash)}`);
      return data ? (data as unknown as ContentAccessDoc) : null;
    },

    async createContentAccess(entry: ContentAccessDoc): Promise<void> {
      await firestoreSetDoc(
        `contentAccess/${encodeURIComponent(entry.tokenHash)}`,
        {
          tokenHash: entry.tokenHash.slice(0, 128),
          email: entry.email.slice(0, 200),
          expiresAtMs: entry.expiresAtMs,
        },
        'createdAt'
      );
    },

    async createLead(lead: {
      name: string;
      email: string;
      source: 'ebook';
      interestCategory: string;
      campaign: string;
      utmSource: string;
      utmMedium: string;
      utmCampaign: string;
      newsletterConsent: boolean;
      consentTimestamp: string;
      deliveryStatus: 'delivered' | 'pending_configuration' | 'failed';
    }): Promise<string> {
      return firestoreAddDoc(
        'leads',
        {
          name: lead.name.slice(0, 120),
          email: lead.email.slice(0, 200),
          source: lead.source,
          interestCategory: lead.interestCategory.slice(0, 80),
          campaign: lead.campaign.slice(0, 120),
          utmSource: lead.utmSource.slice(0, 80),
          utmMedium: lead.utmMedium.slice(0, 80),
          utmCampaign: lead.utmCampaign.slice(0, 120),
          newsletterConsent: Boolean(lead.newsletterConsent),
          consentTimestamp: lead.consentTimestamp.slice(0, 60),
          deliveryStatus: lead.deliveryStatus,
        },
        'createdAt'
      );
    },

    async createEmailDelivery(entry: {
      recipientEmail: string;
      templateType: string;
      provider: string;
      status: 'sent' | 'unconfigured' | 'failed';
      detail: string;
    }): Promise<void> {
      await firestoreAddDoc(
        'emailDeliveries',
        {
          recipientEmail: entry.recipientEmail.slice(0, 200),
          templateType: entry.templateType.slice(0, 80),
          provider: entry.provider.slice(0, 60),
          status: entry.status,
          detail: entry.detail.slice(0, 500),
        },
        'createdAt'
      );
    },
  };

  const storageStore = {
    async readFile(
      objectPath: string
    ): Promise<{ bytes: Uint8Array; contentType?: string } | null> {
      if (!isValidGatedObjectPath(objectPath)) return null;
      const bucket =
        config.storageBucket ||
        (config.projectId ? `${config.projectId}.firebasestorage.app` : '');
      if (!bucket) {
        throw new WorkerBackendIamError('Firebase Storage bucket is not configured.');
      }

      const token = await getGoogleAccessToken(config.credentialsJson, config.projectId);
      const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(
        bucket
      )}/o/${encodeURIComponent(objectPath)}?alt=media`;
      const resp = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 404) return null;
      if (resp.status === 403 || resp.status === 401) {
        throw new WorkerBackendIamError(
          'Server-side Firebase Storage access is not authorized for the backend service account.'
        );
      }
      if (!resp.ok) {
        throw new Error(`Firebase Storage download failed (HTTP ${resp.status}).`);
      }
      return {
        bytes: new Uint8Array(await resp.arrayBuffer()),
        contentType: resp.headers.get('content-type') || 'application/octet-stream',
      };
    },

    async writeEbookPdf(bytes: Uint8Array): Promise<string> {
      const sb = getSupabaseConfig();
      const objectPath = `gated/ebooks/${crypto.randomUUID()}.pdf`;
      const resp = await fetch(supabaseObjectUrl(sb.baseUrl, sb.bucket, objectPath), {
        method: 'POST',
        headers: buildSupabaseHeaders(sb.serviceRoleKey, {
          'Content-Type': 'application/pdf',
          'x-upsert': 'false',
        }),
        body: toArrayBuffer(bytes),
      });
      if (!resp.ok) {
        const detail = (await resp.text().catch(() => '')).slice(0, 160);
        throw new WorkerBackendIamError(
          `Supabase could not store the eBook PDF (HTTP ${resp.status}${detail ? `: ${detail}` : ''}).`
        );
      }
      return objectPath;
    },

    async readEbookPdf(
      objectPath: string
    ): Promise<{ bytes: Uint8Array; contentType?: string } | null> {
      if (!isValidGatedObjectPath(objectPath)) return null;
      const sb = getSupabaseConfig();
      const resp = await fetch(supabaseObjectUrl(sb.baseUrl, sb.bucket, objectPath), {
        method: 'GET',
        headers: buildSupabaseHeaders(sb.serviceRoleKey),
      });
      if (resp.status === 404) return null;
      if (!resp.ok) {
        const detail = (await resp.text().catch(() => '')).slice(0, 160);
        throw new WorkerBackendIamError(
          `Supabase could not retrieve the eBook PDF (HTTP ${resp.status}${detail ? `: ${detail}` : ''}).`
        );
      }
      return {
        bytes: new Uint8Array(await resp.arrayBuffer()),
        contentType: resp.headers.get('content-type') || 'application/pdf',
      };
    },
  };

  return { dataStore, storageStore };
}
