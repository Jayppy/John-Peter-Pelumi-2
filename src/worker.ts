import { z } from 'zod';
import firebaseConfig from '../firebase-applet-config.json';
import {
  buildSafeBaseUrl,
  escapeHtml,
  InvalidSealedPayloadError,
  isValidGatedObjectPath,
  MissingProductionSecretError,
  resolveCanonicalEbookDownloadEdge,
  resolveWorkerSecrets,
  type RuntimeSecrets,
  sealTextWithSecretEdge,
  sha256Hex,
  signAccessTokenWithSecretEdge,
  unsealTextWithSecretEdge,
  verifyAccessTokenWithSecretEdge,
} from './worker/edgeCrypto';
import {
  createWorkerFirebaseClients,
  verifyFirebaseIdTokenEdge,
  WorkerBackendIamError,
} from './worker/firebaseRest';

export interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsFetcher;
  NODE_ENV?: string;
  WORKER_ENV?: string;
  APP_URL?: string;
  ADMIN_EMAIL?: string;
  SESSION_SECRET?: string;
  CONTENT_SEAL_SECRET?: string;
  GOOGLE_APPLICATION_CREDENTIALS_JSON?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_EBOOK_BUCKET?: string;
  EMAIL_PROVIDER?: string;
  EMAIL_FROM?: string;
  EMAIL_FROM_NAME?: string;
  RESEND_API_KEY?: string;
  TRANSLATION_API_KEY?: string;
  GA4_MEASUREMENT_ID?: string;
  META_PIXEL_ID?: string;
  META_CAPI_ACCESS_TOKEN?: string;
  GOOGLE_ADS_DEVELOPER_TOKEN?: string;
  GOOGLE_ADS_CLIENT_ID?: string;
  GOOGLE_ADS_REFRESH_TOKEN?: string;
  GOOGLE_ADS_CUSTOMER_ID?: string;
}

type EmailDeliveryStage =
  | 'email_provider_configured'
  | 'email_provider_pending'
  | 'pdf_unavailable'
  | 'email_delivered'
  | 'delivery_failed';

const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_PDF_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_JSON_BODY_BYTES = 1024 * 1024;

// Isolate-scoped rate limits & FX cache
const rateWindows = new Map<string, { count: number; resetAt: number }>();
let fxCache: {
  base: string;
  provider: string;
  rates: Record<string, number>;
  updatedAtIso: string;
  fetchedAtMs: number;
  isFallback: boolean;
} | null = null;

function jsonResponse(payload: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function checkRateLimit(ip: string, path: string, maxRequests: number, windowMs: number): Response | null {
  const key = `${ip || 'unknown'}:${path}`;
  const now = Date.now();
  if (rateWindows.size > 10000) {
    rateWindows.clear();
  }
  const existing = rateWindows.get(key);
  if (!existing || existing.resetAt < now) {
    rateWindows.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  if (existing.count >= maxRequests) {
    return jsonResponse(
      { error: 'Too many requests from this address. Please wait a minute before trying again.' },
      429
    );
  }
  existing.count += 1;
  return null;
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      try {
        out[k] = decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        out[k] = part.slice(idx + 1).trim();
      }
    }
  }
  return out;
}

function extractRawVisitorToken(req: Request, url: URL, allowQueryToken = false): string | null {
  if (allowQueryToken) {
    const qt = url.searchParams.get('token');
    if (qt && qt.trim()) return qt.trim();
  }
  const headerToken = req.headers.get('X-Access-Token');
  if (headerToken && headerToken.trim()) return headerToken.trim();
  const cookies = parseCookies(req.headers.get('Cookie'));
  if (cookies.jpp_access && cookies.jpp_access.trim()) return cookies.jpp_access.trim();
  return null;
}

function safeDownloadFilename(rawName: string | undefined, fallback: string): string {
  const cleaned = (rawName || fallback).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140);
  return cleaned || fallback;
}

async function readJsonBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  const text = await req.text();
  if (text.length > MAX_JSON_BODY_BYTES) {
    throw new SyntaxError('Request body exceeds limit.');
  }
  if (!text.trim()) return {} as T;
  return JSON.parse(text) as T;
}

function getWorkerEmailConfig(env: WorkerEnv) {
  const resendKey = env.RESEND_API_KEY?.trim();
  const emailFrom = env.EMAIL_FROM?.trim();
  if (resendKey) {
    const senderConfigured = Boolean(emailFrom);
    return {
      configured: senderConfigured,
      provider: 'resend' as const,
      credentialsPresent: true,
      senderConfigured,
    };
  }
  return {
    configured: false,
    provider: 'none' as const,
    credentialsPresent: false,
    senderConfigured: Boolean(emailFrom),
  };
}

async function sendEmailViaResend(
  env: WorkerEnv,
  params: {
    to: string;
    subject: string;
    text: string;
    html: string;
    senderName?: string;
    senderEmail?: string;
  }
): Promise<{ status: 'sent' | 'unconfigured' | 'failed'; provider: string; detail: string }> {
  const cfg = getWorkerEmailConfig(env);
  if (!cfg.configured || !env.RESEND_API_KEY?.trim()) {
    return {
      status: 'unconfigured',
      provider: 'none',
      detail: 'Email provider pending configuration (set RESEND_API_KEY and EMAIL_FROM in Cloudflare secrets).',
    };
  }

  const rawFromEmail = (params.senderEmail || env.EMAIL_FROM || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  const rawFromName = (params.senderName || env.EMAIL_FROM_NAME || 'John Peter Pelumi')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/[<>]/g, '')
    .trim();

  if (!rawFromEmail) {
    return {
      status: 'unconfigured',
      provider: 'resend',
      detail: 'EMAIL_FROM address is not configured.',
    };
  }

  let formattedFrom = '';
  const angleMatch = /^([^<>]*?)<\s*([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)\s*>$/.exec(rawFromEmail);
  if (angleMatch) {
    const label = angleMatch[1].trim() || rawFromName;
    formattedFrom = label ? `${label} <${angleMatch[2]}>` : angleMatch[2];
  } else if (/^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(rawFromEmail)) {
    formattedFrom = rawFromName ? `${rawFromName} <${rawFromEmail}>` : rawFromEmail;
  } else {
    return {
      status: 'failed',
      provider: 'resend',
      detail:
        'EMAIL_FROM must be a full email address on your verified Resend domain (for example: hello@yourdomain.com), not just a domain name.',
    };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: formattedFrom,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      return {
        status: 'failed',
        provider: 'resend',
        detail: `Resend HTTP ${resp.status}: ${errBody.slice(0, 200)}`,
      };
    }

    return { status: 'sent', provider: 'resend', detail: 'Delivered via Resend API.' };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'resend',
      detail: err instanceof Error ? err.message.slice(0, 200) : 'Email delivery error',
    };
  }
}

function handleBackendError(err: unknown, fallbackMsg: string): Response {
  if (err instanceof MissingProductionSecretError || err instanceof WorkerBackendIamError) {
    return jsonResponse(
      {
        error: err.message,
        code: 'BACKEND_UNAVAILABLE',
        leadSaved: false,
      },
      503
    );
  }
  if (err instanceof InvalidSealedPayloadError) {
    return jsonResponse({ error: err.message }, 400);
  }
  if (err instanceof SyntaxError) {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }
  return jsonResponse({ error: fallbackMsg }, 500);
}

const unlockSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  durationDays: z.number().int().min(1).max(365).optional(),
  newsletterConsent: z.boolean().default(false),
  honeypot: z.string().optional(),
});

const ebookRequestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  newsletterConsent: z.boolean().default(false),
  campaign: z.string().trim().max(120).optional(),
  utmSource: z.string().trim().max(80).optional(),
  utmMedium: z.string().trim().max(80).optional(),
  utmCampaign: z.string().trim().max(120).optional(),
  honeypot: z.string().optional(),
});

const enquirySchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  whatsapp: z.string().max(40).optional(),
  category: z.string().trim().min(1).max(80),
  message: z.string().trim().min(5).max(3000),
  honeypot: z.string().optional(),
});

const workerHandler = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();
    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
      'unknown';

    if (pathname.startsWith('/private_assets')) {
      return new Response(null, { status: 404 });
    }

    if (pathname === '/health' && method === 'GET') {
      return jsonResponse({ status: 'ok', runtime: 'cloudflare-workers', version: '2026-12-09-v2' });
    }

    const reqProto =
      request.headers.get('x-forwarded-proto') ||
      (url.protocol === 'https:' ? 'https' : 'http');
    const reqHost = request.headers.get('host') || url.host;

    if (pathname === '/robots.txt' && method === 'GET') {
      const baseUrl = buildSafeBaseUrl(env.APP_URL, reqProto, reqHost);
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`,
        {
          status: 200,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }
      );
    }

    if (pathname === '/sitemap.xml' && method === 'GET') {
      const baseUrl = buildSafeBaseUrl(env.APP_URL, reqProto, reqHost);
      const routes = [
        '/',
        '/about',
        '/how-it-works',
        '/organization',
        '/my-journey',
        '/what-i-do',
        '/products',
        '/business-opportunity',
        '/creative-work',
        '/resources/ebook',
        '/resources',
        '/insights',
        '/contact',
        '/privacy-policy',
        '/terms',
        '/cookie-policy',
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
        .map((r) => `  <url><loc>${baseUrl}${r}</loc><changefreq>weekly</changefreq></url>`)
        .join('\n')}\n</urlset>`;
      return new Response(xml, {
        status: 200,
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      });
    }

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    // FX endpoint works even before Firebase secrets are added
    if (pathname === '/api/fx/rates' && method === 'GET') {
      const base =
        (url.searchParams.get('base') || 'NGN')
          .replace(/[^a-zA-Z]/g, '')
          .toUpperCase()
          .slice(0, 6) || 'NGN';
      const now = Date.now();
      if (fxCache && fxCache.base === base && now - fxCache.fetchedAtMs < 6 * 60 * 60 * 1000) {
        return jsonResponse(fxCache);
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(
          `https://api.frankfurter.dev/v2/rates?base=${encodeURIComponent(base.toLowerCase())}`,
          { signal: controller.signal }
        );
        clearTimeout(timeout);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const payload = (await resp.json()) as Array<{
          date?: string;
          base?: string;
          quote?: string;
          rate?: number;
        }>;
        if (!Array.isArray(payload) || payload.length === 0) {
          throw new Error('Unexpected Frankfurter v2 response');
        }

        const rates: Record<string, number> = { [base]: 1 };
        let latestDate = '';
        for (const entry of payload) {
          if (
            entry &&
            typeof entry.quote === 'string' &&
            typeof entry.rate === 'number' &&
            Number.isFinite(entry.rate) &&
            entry.rate > 0
          ) {
            rates[entry.quote.toUpperCase()] = entry.rate;
            if (entry.date && entry.date > latestDate) {
              latestDate = entry.date;
            }
          }
        }
        if (Object.keys(rates).length <= 1) {
          throw new Error('No usable currency quotes returned');
        }
        fxCache = {
          base,
          provider: 'Frankfurter API v2 (api.frankfurter.dev)',
          rates,
          updatedAtIso: latestDate ? `${latestDate}T00:00:00.000Z` : new Date().toISOString(),
          fetchedAtMs: now,
          isFallback: false,
        };
        return jsonResponse(fxCache);
      } catch {
        if (fxCache && fxCache.base === base) {
          return jsonResponse({ ...fxCache, isFallback: true });
        }
        return jsonResponse({
          base,
          provider: 'Unavailable (NGN reference retained)',
          rates: { [base]: 1 },
          updatedAtIso: '',
          isFallback: true,
        });
      }
    }

    if (pathname === '/api/translate' && method === 'POST') {
      const blocked = checkRateLimit(clientIp, pathname, 20, 60_000);
      if (blocked) return blocked;

      try {
        const body = await readJsonBody<{
          targetLanguage?: string;
          texts?: Record<string, string>;
        }>(request);
        const targetLanguage = String(body.targetLanguage || 'en').slice(0, 12);
        const texts = body.texts;
        const apiKey = env.TRANSLATION_API_KEY?.trim();

        if (!apiKey || !texts || typeof texts !== 'object' || targetLanguage === 'en') {
          return jsonResponse({
            configured: false,
            provider: 'none',
            translations: {},
          });
        }

        const entries = Object.entries(texts).slice(0, 60);
        const resp = await fetch(
          `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              q: entries.map(([, v]) => v),
              source: 'en',
              target: targetLanguage,
              format: 'text',
            }),
          }
        );
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = (await resp.json()) as {
          data?: { translations?: { translatedText: string }[] };
        };
        const out: Record<string, string> = {};
        entries.forEach(([k], i) => {
          const translated = data.data?.translations?.[i]?.translatedText;
          if (translated) out[k] = translated;
        });
        return jsonResponse({
          configured: true,
          provider: 'google-cloud-translate',
          translations: out,
        });
      } catch {
        return jsonResponse({
          configured: false,
          provider: 'error-fallback',
          translations: {},
        });
      }
    }

    // Secrets & Firebase REST initialization for security-critical routes
    let secrets: RuntimeSecrets;
    try {
      secrets = resolveWorkerSecrets(env);
    } catch (err) {
      return handleBackendError(err, 'Server secret configuration error.');
    }

    const adminEmail = (env.ADMIN_EMAIL || 'johnpelumi50@gmail.com').trim().toLowerCase();
    const projectId = firebaseConfig.projectId || '';
    const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
    const storageBucket = firebaseConfig.storageBucket || '';

    const { dataStore, storageStore } = createWorkerFirebaseClients({
      projectId,
      databaseId,
      storageBucket,
      credentialsJson: env.GOOGLE_APPLICATION_CREDENTIALS_JSON,
      supabaseUrl: env.SUPABASE_URL || '',
      supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
      supabaseEbookBucket: env.SUPABASE_EBOOK_BUCKET || '',
    });

    async function verifyAdminBearer(): Promise<{ uid: string; email: string } | null> {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
      const idToken = authHeader.slice(7).trim();
      return verifyFirebaseIdTokenEdge(idToken, projectId, adminEmail);
    }

    async function verifyAuthorizedVisitor(options: {
      allowQueryToken?: boolean;
      expectedScopes: ('gated_content' | 'ebook_download')[];
    }) {
      const rawToken = extractRawVisitorToken(request, url, options.allowQueryToken);
      if (!rawToken) return null;
      const decoded = await verifyAccessTokenWithSecretEdge(rawToken, secrets.sessionSecret, {
        expectedScopes: options.expectedScopes,
      });
      if (!decoded) return null;

      const tokenHash = await sha256Hex(rawToken);
      const accessDoc = await dataStore.getContentAccess(tokenHash);
      if (!accessDoc || typeof accessDoc.expiresAtMs !== 'number' || accessDoc.expiresAtMs < Date.now()) {
        return null;
      }
      return { decoded, tokenHash, accessDoc };
    }

    try {
      // Content Gating Status
      if (pathname === '/api/access/status' && method === 'GET') {
        try {
          const verified = await verifyAuthorizedVisitor({ expectedScopes: ['gated_content'] });
          if (!verified) return jsonResponse({ unlocked: false });
          return jsonResponse({ unlocked: true, expiresAtMs: verified.accessDoc.expiresAtMs });
        } catch {
          return jsonResponse({ unlocked: false });
        }
      }

      if (pathname === '/api/access/unlock' && method === 'POST') {
        const blocked = checkRateLimit(clientIp, pathname, 12, 60_000);
        if (blocked) return blocked;

        const body = await readJsonBody(request);
        const parsed = unlockSchema.safeParse(body);
        if (!parsed.success) {
          return jsonResponse({ error: 'Please provide a valid name and email address.' }, 400);
        }
        if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
          return jsonResponse({ error: 'Submission rejected.' }, 400);
        }

        const publicSettings = await dataStore.getSiteSettings('public').catch(() => null);
        const configuredDays =
          publicSettings?.unlockDurationDays && publicSettings.unlockDurationDays >= 1
            ? Math.min(365, Math.floor(publicSettings.unlockDurationDays))
            : 30;
        const effectiveDays = Math.min(configuredDays, parsed.data.durationDays ?? configuredDays);

        const now = Date.now();
        const maxAgeMs = effectiveDays * 24 * 60 * 60 * 1000;
        const expiresAtMs = now + maxAgeMs;
        const sub = (await sha256Hex(parsed.data.email.toLowerCase())).slice(0, 24);
        const token = await signAccessTokenWithSecretEdge(
          { scope: 'gated_content', sub, iat: now, exp: expiresAtMs },
          secrets.sessionSecret
        );
        const tokenHash = await sha256Hex(token);

        await dataStore.createContentAccess({
          tokenHash,
          email: parsed.data.email.toLowerCase().slice(0, 200),
          expiresAtMs,
        });

        const isHttps = reqProto === 'https';
        const cookieFlags = [
          `jpp_access=${encodeURIComponent(token)}`,
          'Path=/',
          `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
          'HttpOnly',
          isHttps ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax',
        ].join('; ');

        return jsonResponse(
          { unlocked: true, token, expiresAtMs },
          200,
          { 'Set-Cookie': cookieFlags }
        );
      }

      if (pathname === '/api/access/unseal' && method === 'POST') {
        const body = await readJsonBody<{ sealedPayload?: string }>(request);
        const sealedPayload = String(body.sealedPayload || '');
        if (!sealedPayload) return jsonResponse({ plaintext: '' });

        const admin = await verifyAdminBearer();
        const visitor = admin
          ? null
          : await verifyAuthorizedVisitor({ expectedScopes: ['gated_content'] });

        if (!admin && !visitor) {
          return jsonResponse(
            { error: 'Your content access has expired or has not been unlocked yet.' },
            401
          );
        }

        const plaintext = await unsealTextWithSecretEdge(sealedPayload, secrets.contentSealSecret);
        if (!admin && isValidGatedObjectPath(plaintext)) {
          return jsonResponse({ error: 'Private storage paths cannot be exposed directly.' }, 403);
        }
        return jsonResponse({ plaintext });
      }

      // Admin Private eBook PDF Upload
      if (pathname === '/api/admin/ebook/upload' && method === 'POST') {
        const admin = await verifyAdminBearer();
        if (!admin) return jsonResponse({ error: 'Administrator verification required.' }, 403);

        const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
        if (!contentType.includes('application/pdf')) {
          return jsonResponse({ error: 'Content-Type must be application/pdf.' }, 400);
        }

        const rawBuf = new Uint8Array(await request.arrayBuffer());
        if (rawBuf.byteLength < 5 || rawBuf.byteLength > MAX_PDF_UPLOAD_BYTES) {
          return jsonResponse(
            { error: 'Please upload a valid non-empty PDF file (max 25MB).' },
            400
          );
        }
        const headerStr = new TextDecoder().decode(rawBuf.subarray(0, 5));
        if (headerStr !== '%PDF-') {
          return jsonResponse({ error: 'Uploaded file must be a valid PDF document.' }, 400);
        }

        const objectPath = await storageStore.writeEbookPdf(rawBuf);
        return jsonResponse({ objectPath }, 201);
      }

      // Admin Content Sealing
      if (pathname === '/api/admin/seal' && method === 'POST') {
        const admin = await verifyAdminBearer();
        if (!admin) return jsonResponse({ error: 'Administrator verification required.' }, 403);

        const body = await readJsonBody<{ plaintext?: string }>(request);
        const plaintext = String(body.plaintext || '');
        if (!plaintext) {
          return jsonResponse({ error: 'Content to seal cannot be empty.' }, 400);
        }

        const sealedPayload = await sealTextWithSecretEdge(plaintext, secrets.contentSealSecret);
        return jsonResponse({ sealedPayload });
      }

      // Secure eBook Request & Canonical Delivery + Instant Signed Download Path
      if (pathname === '/api/ebook/request' && method === 'POST') {
        const blocked = checkRateLimit(clientIp, pathname, 8, 60_000);
        if (blocked) return blocked;

        const body = await readJsonBody(request);
        const parsed = ebookRequestSchema.safeParse(body);
        if (!parsed.success) {
          return jsonResponse({ error: 'Please enter a valid name and email address.' }, 400);
        }
        if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
          return jsonResponse({ error: 'Submission rejected.' }, 400);
        }

        const [ebookDoc, privateSettings, publicSettings] = await Promise.all([
          dataStore.getEbookConfig(),
          dataStore.getSiteSettings('private').catch(() => null),
          dataStore.getSiteSettings('public').catch(() => null),
        ]);

        let canonical: { objectPath: string; title: string; fileName: string } | null = null;
        let readinessIssue: string | null = null;

        try {
          canonical = await resolveCanonicalEbookDownloadEdge(
            ebookDoc,
            secrets.contentSealSecret
          );
        } catch (err) {
          readinessIssue =
            err instanceof InvalidSealedPayloadError
              ? 'eBook configuration contains an invalid asset reference.'
              : 'eBook PDF file is pending upload by the administrator';
        }

        if (!canonical) {
          const providerInfo = getWorkerEmailConfig(env);
          const leadId = await dataStore.createLead({
            name: parsed.data.name,
            email: parsed.data.email.toLowerCase(),
            source: 'ebook',
            interestCategory: 'student_digital_starter_pack',
            campaign: (parsed.data.campaign || parsed.data.utmCampaign || 'ebook_landing').slice(0, 120),
            utmSource: (parsed.data.utmSource || '').slice(0, 80),
            utmMedium: (parsed.data.utmMedium || '').slice(0, 80),
            utmCampaign: (parsed.data.utmCampaign || '').slice(0, 120),
            newsletterConsent: parsed.data.newsletterConsent,
            consentTimestamp: parsed.data.newsletterConsent ? new Date().toISOString() : '',
            deliveryStatus: 'pending_configuration',
          });

          await dataStore.createEmailDelivery({
            recipientEmail: parsed.data.email.toLowerCase(),
            templateType: 'ebook_delivery',
            provider: providerInfo.provider,
            status: 'unconfigured',
            detail: readinessIssue || 'eBook PDF file is pending upload by the administrator',
          });

          return jsonResponse({
            status: 'unconfigured',
            deliveryStage: 'pdf_unavailable' as EmailDeliveryStage,
            provider: providerInfo.provider,
            detail: readinessIssue || 'eBook PDF file is pending upload by the administrator',
            leadId,
            leadSaved: true,
          });
        }

        const durationDays =
          publicSettings?.unlockDurationDays && publicSettings.unlockDurationDays >= 1
            ? Math.min(365, Math.floor(publicSettings.unlockDurationDays))
            : 30;
        const now = Date.now();
        const expiresAtMs = now + durationDays * 24 * 60 * 60 * 1000;
        const sub = (await sha256Hex(parsed.data.email.toLowerCase())).slice(0, 24);

        const downloadToken = await signAccessTokenWithSecretEdge(
          { scope: 'ebook_download', sub, iat: now, exp: expiresAtMs },
          secrets.sessionSecret
        );
        const tokenHash = await sha256Hex(downloadToken);

        await dataStore.createContentAccess({
          tokenHash,
          email: parsed.data.email.toLowerCase().slice(0, 200),
          expiresAtMs,
        });

        const baseUrl = buildSafeBaseUrl(env.APP_URL, reqProto, reqHost);
        const downloadPath = `/api/ebook/download?token=${encodeURIComponent(downloadToken)}`;
        const downloadUrl = `${baseUrl}${downloadPath}`;

        const canonicalSenderName =
          privateSettings?.emailSenderName?.trim() ||
          env.EMAIL_FROM_NAME ||
          'John Peter Pelumi';
        const canonicalSenderEmail =
          privateSettings?.emailSenderAddress?.trim() ||
          env.EMAIL_FROM ||
          publicSettings?.contactEmail?.trim() ||
          '';

        const firstName = parsed.data.name.split(/\s+/)[0];
        const safeName = escapeHtml(firstName);
        const safeTitle = escapeHtml(canonical.title);
        const safeDownloadUrl = escapeHtml(downloadUrl);

        const emailRes = await sendEmailViaResend(env, {
          to: parsed.data.email,
          subject: `Your Copy: ${canonical.title}`,
          senderName: canonicalSenderName,
          senderEmail: canonicalSenderEmail || undefined,
          text: `Hello ${firstName},\n\nThank you for requesting "${canonical.title}".\n\nDownload your PDF here (valid for ${durationDays} days): ${downloadUrl}\n\nBest regards,\nJohn Peter Pelumi`,
          html: `<p>Hello ${safeName},</p><p>Thank you for requesting <strong>${safeTitle}</strong>.</p><p><a href="${safeDownloadUrl}">Download your PDF copy</a> (access valid for ${durationDays} days).</p><p>Best regards,<br/>John Peter Pelumi</p>`,
        });

        const leadDeliveryStatus =
          emailRes.status === 'sent'
            ? 'delivered'
            : emailRes.status === 'unconfigured'
            ? 'pending_configuration'
            : 'failed';

        const [leadId] = await Promise.all([
          dataStore.createLead({
            name: parsed.data.name,
            email: parsed.data.email.toLowerCase(),
            source: 'ebook',
            interestCategory: 'student_digital_starter_pack',
            campaign: (parsed.data.campaign || parsed.data.utmCampaign || 'ebook_landing').slice(0, 120),
            utmSource: (parsed.data.utmSource || '').slice(0, 80),
            utmMedium: (parsed.data.utmMedium || '').slice(0, 80),
            utmCampaign: (parsed.data.utmCampaign || '').slice(0, 120),
            newsletterConsent: parsed.data.newsletterConsent,
            consentTimestamp: parsed.data.newsletterConsent ? new Date().toISOString() : '',
            deliveryStatus: leadDeliveryStatus,
          }),
          dataStore.createEmailDelivery({
            recipientEmail: parsed.data.email.toLowerCase(),
            templateType: 'ebook_delivery',
            provider: emailRes.provider,
            status: emailRes.status,
            detail: emailRes.detail,
          }),
        ]);

        const deliveryStage: EmailDeliveryStage =
          emailRes.status === 'sent'
            ? 'email_delivered'
            : emailRes.status === 'unconfigured'
            ? 'email_provider_pending'
            : 'delivery_failed';

        return jsonResponse({
          ...emailRes,
          deliveryStage,
          leadId,
          leadSaved: true,
          downloadPath,
        });
      }

      // Backend-Controlled eBook PDF Streaming Download
      if (pathname === '/api/ebook/download' && method === 'GET') {
        const admin = await verifyAdminBearer();
        const visitor = admin
          ? null
          : await verifyAuthorizedVisitor({
              allowQueryToken: true,
              expectedScopes: ['ebook_download', 'gated_content'],
            });

        if (!admin && !visitor) {
          return jsonResponse(
            { error: 'Valid authorization or unexpired eBook access token is required.' },
            401
          );
        }

        const ebookDoc = await dataStore.getEbookConfig();
        if (!ebookDoc || (!ebookDoc.published && !admin) || !ebookDoc.pdfReady || !ebookDoc.sealedPdfUrl) {
          return jsonResponse({ error: 'eBook PDF is not available for download yet.' }, 404);
        }

        const objectPath = await unsealTextWithSecretEdge(
          ebookDoc.sealedPdfUrl,
          secrets.contentSealSecret
        );
        if (!isValidGatedObjectPath(objectPath)) {
          return jsonResponse({ error: 'Invalid gated storage reference.' }, 400);
        }

        let fileData: { bytes: Uint8Array; contentType?: string } | null = null;
        try {
          fileData = await storageStore.readEbookPdf(objectPath);
        } catch (ebookStorageErr) {
          fileData = await storageStore.readFile(objectPath).catch(() => null);
          if (!fileData) throw ebookStorageErr;
        }
        if (!fileData) {
          fileData = await storageStore.readFile(objectPath);
        }
        if (!fileData || !fileData.bytes || fileData.bytes.byteLength === 0) {
          return jsonResponse({ error: 'Stored PDF file could not be found.' }, 404);
        }

        const fileName = safeDownloadFilename(
          ebookDoc.pdfFileName,
          'Student_Digital_Starter_Pack.pdf'
        );
        const bodyCopy = new Uint8Array(fileData.bytes.byteLength);
        bodyCopy.set(fileData.bytes);
        return new Response(bodyCopy.buffer, {
          status: 200,
          headers: {
            'Content-Type': fileData.contentType || 'application/pdf',
            'Content-Length': String(fileData.bytes.byteLength),
            'Content-Disposition': `attachment; filename="${fileName}"`,
            'Cache-Control': 'private, no-store, no-cache, must-revalidate',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      // Backend-Controlled Gated Resource Download
      const resourceMatch = /^\/api\/resources\/([^/]+)\/download$/.exec(pathname);
      if (resourceMatch && method === 'GET') {
        const resourceId = decodeURIComponent(resourceMatch[1] || '');
        if (!VALID_DOC_ID_REGEX.test(resourceId)) {
          return jsonResponse({ error: 'Invalid resource identifier.' }, 400);
        }

        const admin = await verifyAdminBearer();
        const resource = await dataStore.getResourceById(resourceId);
        if (!resource || (!resource.published && !admin)) {
          return jsonResponse({ error: 'Resource not found.' }, 404);
        }

        if (resource.isGated !== false && !admin) {
          const visitor = await verifyAuthorizedVisitor({ expectedScopes: ['gated_content'] });
          if (!visitor) {
            return jsonResponse(
              { error: 'Your 30-day access has expired or has not been unlocked yet.' },
              401
            );
          }
        }

        if (!resource.sealedFileUrl) {
          return jsonResponse({ error: 'No downloadable file uploaded for this resource yet.' }, 404);
        }

        const objectPath = await unsealTextWithSecretEdge(
          resource.sealedFileUrl,
          secrets.contentSealSecret
        );
        if (!isValidGatedObjectPath(objectPath)) {
          return jsonResponse({ error: 'Invalid resource storage path.' }, 400);
        }

        const fileData = await storageStore.readFile(objectPath);
        if (!fileData || !fileData.bytes || fileData.bytes.byteLength === 0) {
          return jsonResponse({ error: 'Stored resource file could not be found.' }, 404);
        }

        const fileName = safeDownloadFilename(resource.fileName, 'resource-file.pdf');
        const bodyCopy = new Uint8Array(fileData.bytes.byteLength);
        bodyCopy.set(fileData.bytes);
        return new Response(bodyCopy.buffer, {
          status: 200,
          headers: {
            'Content-Type': fileData.contentType || 'application/octet-stream',
            'Content-Length': String(fileData.bytes.byteLength),
            'Content-Disposition': `attachment; filename="${fileName}"`,
            'Cache-Control': 'private, no-store, no-cache, must-revalidate',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      // Backend-Controlled Gated Article Attachment Download
      const articleMatch = /^\/api\/articles\/([^/]+)\/attachment$/.exec(pathname);
      if (articleMatch && method === 'GET') {
        const articleId = decodeURIComponent(articleMatch[1] || '');
        if (!VALID_DOC_ID_REGEX.test(articleId)) {
          return jsonResponse({ error: 'Invalid article identifier.' }, 400);
        }

        const admin = await verifyAdminBearer();
        const article = await dataStore.getArticleById(articleId);
        if (!article || (!article.published && !admin)) {
          return jsonResponse({ error: 'Article not found.' }, 404);
        }

        if (article.isGated !== false && !admin) {
          const visitor = await verifyAuthorizedVisitor({ expectedScopes: ['gated_content'] });
          if (!visitor) {
            return jsonResponse(
              { error: 'Your 30-day access has expired or has not been unlocked yet.' },
              401
            );
          }
        }

        if (!article.sealedAttachmentUrl) {
          return jsonResponse({ error: 'No attachment uploaded for this article.' }, 404);
        }

        const objectPath = await unsealTextWithSecretEdge(
          article.sealedAttachmentUrl,
          secrets.contentSealSecret
        );
        if (!isValidGatedObjectPath(objectPath)) {
          return jsonResponse({ error: 'Invalid attachment storage path.' }, 400);
        }

        const fileData = await storageStore.readFile(objectPath);
        if (!fileData || !fileData.bytes || fileData.bytes.byteLength === 0) {
          return jsonResponse({ error: 'Stored attachment file could not be found.' }, 404);
        }

        const fileName = safeDownloadFilename(article.attachmentName, 'article-attachment.pdf');
        const bodyCopy = new Uint8Array(fileData.bytes.byteLength);
        bodyCopy.set(fileData.bytes);
        return new Response(bodyCopy.buffer, {
          status: 200,
          headers: {
            'Content-Type': fileData.contentType || 'application/octet-stream',
            'Content-Length': String(fileData.bytes.byteLength),
            'Content-Disposition': `attachment; filename="${fileName}"`,
            'Cache-Control': 'private, no-store, no-cache, must-revalidate',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      // Enquiry Notification
      if (pathname === '/api/enquiries/notify' && method === 'POST') {
        const blocked = checkRateLimit(clientIp, pathname, 8, 60_000);
        if (blocked) return blocked;

        const body = await readJsonBody(request);
        const parsed = enquirySchema.safeParse(body);
        if (!parsed.success) {
          return jsonResponse({ error: 'Please complete all required enquiry fields.' }, 400);
        }
        if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
          return jsonResponse({ error: 'Submission rejected.' }, 400);
        }

        const privateSettings = await dataStore.getSiteSettings('private').catch(() => null);
        const publicSettings = await dataStore.getSiteSettings('public').catch(() => null);
        const target =
          privateSettings?.notificationEmail?.trim() ||
          publicSettings?.contactEmail?.trim() ||
          adminEmail;

        const safeFullName = escapeHtml(parsed.data.fullName);
        const safeEmail = escapeHtml(parsed.data.email);
        const safeWhatsapp = escapeHtml(parsed.data.whatsapp || 'N/A');
        const safeCategory = escapeHtml(parsed.data.category);
        const safeMessage = escapeHtml(parsed.data.message).replace(/\n/g, '<br/>');

        const emailRes = await sendEmailViaResend(env, {
          to: target,
          subject: `New Enquiry (${parsed.data.category}) from ${parsed.data.fullName}`,
          text: `Name: ${parsed.data.fullName}\nEmail: ${parsed.data.email}\nWhatsApp: ${parsed.data.whatsapp || 'N/A'}\nCategory: ${parsed.data.category}\n\n${parsed.data.message}`,
          html: `<p><strong>Name:</strong> ${safeFullName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>WhatsApp:</strong> ${safeWhatsapp}</p><p><strong>Category:</strong> ${safeCategory}</p><p>${safeMessage}</p>`,
        });

        await dataStore
          .createEmailDelivery({
            recipientEmail: target.toLowerCase(),
            templateType: 'enquiry_notification',
            provider: emailRes.provider,
            status: emailRes.status,
            detail: emailRes.detail,
          })
          .catch(() => {});

        return jsonResponse({
          rateLimitOk: true,
          emailStatus: emailRes.status,
          detail: emailRes.detail,
        });
      }

      // Admin Integrations Status
      if (pathname === '/api/admin/integrations-status' && method === 'GET') {
        const admin = await verifyAdminBearer();
        if (!admin) return jsonResponse({ error: 'Administrator verification required.' }, 403);

        const emailCfg = getWorkerEmailConfig(env);
        const googleAdsConfigured = Boolean(
          env.GOOGLE_ADS_DEVELOPER_TOKEN &&
            env.GOOGLE_ADS_CLIENT_ID &&
            env.GOOGLE_ADS_REFRESH_TOKEN &&
            env.GOOGLE_ADS_CUSTOMER_ID
        );
        const metaCapiConfigured = Boolean(env.META_PIXEL_ID && env.META_CAPI_ACCESS_TOKEN);

        return jsonResponse({
          ga4: {
            configured: Boolean(env.GA4_MEASUREMENT_ID),
            measurementIdPresent: Boolean(env.GA4_MEASUREMENT_ID),
          },
          googleAds: {
            configured: googleAdsConfigured,
            note: googleAdsConfigured
              ? 'Google Ads OAuth credentials present.'
              : 'Google Ads API not connected. Add GOOGLE_ADS_* credentials in Cloudflare Worker secrets.',
            campaigns: [],
          },
          metaCapi: {
            configured: metaCapiConfigured,
            note: metaCapiConfigured
              ? 'Meta Conversions API token present.'
              : 'Meta Marketing API not connected. Add META_PIXEL_ID and META_CAPI_ACCESS_TOKEN in Cloudflare Worker secrets.',
            campaigns: [],
          },
          emailProvider: {
            ...emailCfg,
            stage: (emailCfg.configured
              ? 'email_provider_configured'
              : 'email_provider_pending') as EmailDeliveryStage,
          },
          secrets: {
            sessionSecretConfigured: !secrets.usingDevFallbackSession,
            contentSealSecretConfigured: !secrets.usingDevFallbackSeal,
            appUrlConfigured: Boolean(env.APP_URL?.trim()),
          },
          translationProvider: {
            configured: Boolean(env.TRANSLATION_API_KEY),
            provider: env.TRANSLATION_API_KEY ? 'google-cloud-translate' : 'none',
          },
        });
      }

      // Admin Email Test
      if (pathname === '/api/admin/email-test' && method === 'POST') {
        const admin = await verifyAdminBearer();
        if (!admin) return jsonResponse({ error: 'Administrator verification required.' }, 403);

        const emailCfg = getWorkerEmailConfig(env);
        if (!emailCfg.configured) {
          return jsonResponse({
            status: 'unconfigured',
            deliveryStage: 'email_provider_pending' as EmailDeliveryStage,
            provider: emailCfg.provider,
            detail:
              'RESEND_API_KEY or EMAIL_FROM is still pending configuration in Cloudflare Worker secrets.',
          });
        }

        const ebookDoc = await dataStore.getEbookConfig().catch(() => null);
        let canonicalReady = false;
        try {
          canonicalReady = Boolean(
            await resolveCanonicalEbookDownloadEdge(ebookDoc, secrets.contentSealSecret)
          );
        } catch {
          canonicalReady = false;
        }

        if (!canonicalReady) {
          return jsonResponse({
            status: 'unconfigured',
            deliveryStage: 'pdf_unavailable' as EmailDeliveryStage,
            provider: emailCfg.provider,
            detail:
              'Resend credentials are present, but outbound eBook delivery remains paused until the PDF is uploaded in /admin/ebooks.',
          });
        }

        const body = await readJsonBody<{ to?: string }>(request);
        const to = String(body.to || admin.email).trim();
        const result = await sendEmailViaResend(env, {
          to,
          subject: 'JPP Platform Email Delivery Test',
          text: 'This is a test message confirming your outbound Resend email configuration on Cloudflare Workers.',
          html: '<p>This is a test message confirming your outbound Resend email configuration on Cloudflare Workers.</p>',
        });

        return jsonResponse({
          ...result,
          deliveryStage: (result.status === 'sent'
            ? 'email_delivered'
            : result.status === 'unconfigured'
            ? 'email_provider_pending'
            : 'delivery_failed') as EmailDeliveryStage,
        });
      }

      return jsonResponse({ error: 'Requested API endpoint does not exist.' }, 404);
    } catch (err) {
      return handleBackendError(err, 'Unexpected Cloudflare Worker API error.');
    }
  },
};

export default workerHandler;
