import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { type Request } from 'express';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import {
  type ArticleDoc,
  type BackendDataStore,
  BackendIamError,
  type BackendStorageStore,
  type ContentAccessDoc,
  createApiApp,
  type ResourceDoc,
  type SiteSettingsDoc,
} from './src/server/app.js';
import {
  type CanonicalEbookRecord,
  isValidGatedObjectPath,
  resolveRuntimeSecrets,
} from './src/server/security.js';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'johnpelumi50@gmail.com').trim().toLowerCase();

const secrets = resolveRuntimeSecrets({
  nodeEnv: process.env.NODE_ENV,
  sessionSecret: process.env.SESSION_SECRET,
  contentSealSecret: process.env.CONTENT_SEAL_SECRET,
});

if (secrets.usingDevFallbackSession || secrets.usingDevFallbackSeal) {
  console.warn(
    'Development notice: SESSION_SECRET and/or CONTENT_SEAL_SECRET unset; using ephemeral in-memory keys in non-production mode.'
  );
}

let firebaseProjectId = '';
let firebaseDatabaseId = '';
let firebaseStorageBucket = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = parsed.projectId || '';
    firebaseDatabaseId = parsed.firestoreDatabaseId || '';
    firebaseStorageBucket = parsed.storageBucket || '';
  }
} catch {
  firebaseProjectId = '';
}

let credential: ReturnType<typeof cert> | undefined = undefined;
const credJson = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON?.trim();
if (credJson) {
  try {
    const parsedCreds = JSON.parse(credJson);
    if (parsedCreds && typeof parsedCreds === 'object' && parsedCreds.private_key && parsedCreds.client_email) {
      if (firebaseProjectId && parsedCreds.project_id && parsedCreds.project_id !== firebaseProjectId) {
        console.error('Error: GOOGLE_APPLICATION_CREDENTIALS_JSON project_id does not match firebase-applet-config.json project ID.');
      } else {
        credential = cert(parsedCreds);
      }
    } else {
      console.error('Error: GOOGLE_APPLICATION_CREDENTIALS_JSON is missing required service-account fields (private_key, client_email).');
    }
  } catch (err) {
    console.error('Error parsing GOOGLE_APPLICATION_CREDENTIALS_JSON:', err instanceof Error ? err.message : String(err));
  }
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({
        ...(credential ? { credential } : {}),
        projectId: firebaseProjectId,
        storageBucket: firebaseStorageBucket || undefined,
      })
  : null;

const adminAuth = adminApp ? getAuth(adminApp) : null;
const adminDb = adminApp
  ? firebaseDatabaseId && firebaseDatabaseId !== '(default)'
    ? getFirestore(adminApp, firebaseDatabaseId)
    : getFirestore(adminApp)
  : null;
const adminStorage = adminApp ? getStorage(adminApp) : null;
const storageBucketName =
  firebaseStorageBucket || (firebaseProjectId ? `${firebaseProjectId}.firebasestorage.app` : '');
const supabaseUrl = (process.env.SUPABASE_URL || '')
  .trim()
  .replace(/^["']+|["']+$/g, '')
  .trim()
  .replace(/\/+$/, '');
const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '')
  .trim()
  .replace(/^["']+|["']+$/g, '')
  .trim();
const supabaseEbookBucket = (process.env.SUPABASE_EBOOK_BUCKET || '')
  .trim()
  .replace(/^["']+|["']+$/g, '')
  .trim();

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

function getSupabaseEbookConfig() {
  if (!supabaseUrl || !supabaseServiceRoleKey || !supabaseEbookBucket) {
    throw new BackendIamError(
      'Supabase private eBook storage is not configured. Check the server environment variables.'
    );
  }

  let rawUrl = supabaseUrl;
  if (/^postgres(ql)?:\/\//i.test(rawUrl)) {
    throw new BackendIamError(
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
      const isSecureProtocol = parsedUrl.protocol === 'https:';
      const isLocalDevelopment =
        parsedUrl.protocol === 'http:' && parsedUrl.hostname === 'localhost';

      if (
        (!isSecureProtocol && !isLocalDevelopment) ||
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
    throw new BackendIamError(
      'Supabase eBook storage URL is invalid. Use your Project URL root like https://your-project-ref.supabase.co.'
    );
  }

  return {
    baseUrl,
    serviceRoleKey: supabaseServiceRoleKey,
    bucket: supabaseEbookBucket,
  };
}

function supabaseEbookObjectUrl(
  baseUrl: string,
  bucket: string,
  objectPath: string
): string {
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  return `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`;
}
function wrapFirebaseAdminError(err: unknown): never {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('Could not load the default credentials') ||
    msg.includes('7 PERMISSION_DENIED') ||
    msg.includes('403')
  ) {
    throw new BackendIamError(
      'Server-side Firebase Admin access is not authorized yet. Ensure the Firebase project has IAM permissions granted for the backend service account.'
    );
  }
  if (msg.includes('The specified bucket does not exist')) {
    throw new BackendIamError(
      'Firebase Storage bucket has not been initialized yet in Firebase Console for this project.'
    );
  }
  throw err instanceof Error ? err : new Error(msg);
}

async function verifyAdminBearer(req: Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ') || !adminAuth) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email_verified || !decoded.email) return null;
    if (decoded.email.toLowerCase() !== ADMIN_EMAIL) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

const dataStore: BackendDataStore = {
  async getEbookConfig(): Promise<CanonicalEbookRecord | null> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const snap = await adminDb.collection('ebooks').doc('student-digital-startup-pack').get();
      if (!snap.exists) return null;
      const data = snap.data() as CanonicalEbookRecord;
      if (data.title === 'Student Digital Startup Pack') {
        return { ...data, title: 'Student Digital Starter Pack' };
      }
      return data;
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async getResourceById(id: string): Promise<ResourceDoc | null> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const snap = await adminDb.collection('resources').doc(id).get();
      if (!snap.exists) return null;
      return { id: snap.id, ...(snap.data() as Omit<ResourceDoc, 'id'>) };
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async getArticleById(id: string): Promise<ArticleDoc | null> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const snap = await adminDb.collection('articles').doc(id).get();
      if (!snap.exists) return null;
      return { id: snap.id, ...(snap.data() as Omit<ArticleDoc, 'id'>) };
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async getSiteSettings(scope: 'public' | 'private'): Promise<SiteSettingsDoc | null> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const snap = await adminDb.collection('siteSettings').doc(scope).get();
      return snap.exists ? (snap.data() as SiteSettingsDoc) : null;
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async getContentAccess(tokenHash: string): Promise<ContentAccessDoc | null> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const snap = await adminDb.collection('contentAccess').doc(tokenHash).get();
      return snap.exists ? (snap.data() as ContentAccessDoc) : null;
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async createContentAccess(entry: ContentAccessDoc): Promise<void> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      await adminDb.collection('contentAccess').doc(entry.tokenHash).set({
        tokenHash: entry.tokenHash.slice(0, 128),
        email: entry.email.slice(0, 200),
        expiresAtMs: entry.expiresAtMs,
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async createLead(lead): Promise<string> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      const ref = adminDb.collection('leads').doc();
      await ref.set({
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
        createdAt: FieldValue.serverTimestamp(),
      });
      return ref.id;
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  async createEmailDelivery(entry): Promise<void> {
    if (!adminDb) throw new BackendIamError('Firestore Admin client not initialized.');
    try {
      await adminDb.collection('emailDeliveries').doc().set({
        recipientEmail: entry.recipientEmail.slice(0, 200),
        templateType: entry.templateType.slice(0, 80),
        provider: entry.provider.slice(0, 60),
        status: entry.status,
        detail: entry.detail.slice(0, 500),
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },
};

const storageStore: BackendStorageStore = {
  // Existing Firebase storage: resources and article attachments.
  async readFile(objectPath: string): Promise<{ buffer: Buffer; contentType?: string } | null> {
    if (!adminStorage || !storageBucketName) {
      throw new BackendIamError('Firebase Storage Admin client not initialized.');
    }

    if (!isValidGatedObjectPath(objectPath)) {
      return null;
    }

    try {
      const file = adminStorage.bucket(storageBucketName).file(objectPath);
      const [exists] = await file.exists();
      if (!exists) return null;

      const [metadata] = await file.getMetadata();
      const [buffer] = await file.download();

      return {
        buffer,
        contentType: metadata.contentType,
      };
    } catch (err) {
      wrapFirebaseAdminError(err);
    }
  },

  // Supabase storage: eBook PDF uploads.
  async writeEbookPdf(buffer: Buffer): Promise<string> {
    const config = getSupabaseEbookConfig();
    const objectPath = `gated/ebooks/${crypto.randomUUID()}.pdf`;

    try {
      const response = await fetch(
        supabaseEbookObjectUrl(config.baseUrl, config.bucket, objectPath),
        {
          method: 'POST',
          headers: buildSupabaseHeaders(config.serviceRoleKey, {
            'Content-Type': 'application/pdf',
            'x-upsert': 'false',
          }),
          body: new Uint8Array(buffer),
        }
      );

      if (!response.ok) {
        const detail = (await response.text().catch(() => '')).slice(0, 160);
        throw new BackendIamError(
          `Supabase could not store the eBook PDF (HTTP ${response.status}${detail ? `: ${detail}` : ''}).`
        );
      }

      return objectPath;
    } catch (err) {
      if (err instanceof BackendIamError) throw err;
      throw new BackendIamError('Supabase eBook storage is currently unavailable.');
    }
  },

  // Supabase storage: eBook PDF downloads.
  async readEbookPdf(
    objectPath: string
  ): Promise<{ buffer: Buffer; contentType?: string } | null> {
    if (!isValidGatedObjectPath(objectPath)) {
      return null;
    }

    const config = getSupabaseEbookConfig();

    try {
      const response = await fetch(
        supabaseEbookObjectUrl(config.baseUrl, config.bucket, objectPath),
        {
          method: 'GET',
          headers: buildSupabaseHeaders(config.serviceRoleKey),
        }
      );

      if (response.status === 404) return null;

      if (!response.ok) {
        const detail = (await response.text().catch(() => '')).slice(0, 160);
        throw new BackendIamError(
          `Supabase could not retrieve the eBook PDF (HTTP ${response.status}${detail ? `: ${detail}` : ''}).`
        );
      }

      return {
        buffer: Buffer.from(await response.arrayBuffer()),
        contentType: response.headers.get('content-type') || 'application/pdf',
      };
    } catch (err) {
      if (err instanceof BackendIamError) throw err;
      throw new BackendIamError('Supabase eBook storage is currently unavailable.');
    }
  },
};
const app = createApiApp({
  secrets,
  adminEmail: ADMIN_EMAIL,
  verifyAdminBearer,
  dataStore,
  storageStore,
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

async function startServer() {
  app.use('/private_assets', (_req, res) => {
    res.status(404).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
