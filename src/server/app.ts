import crypto from 'crypto';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import {
  buildSafeBaseUrl,
  type CanonicalEbookRecord,
  escapeHtml,
  hashToken,
  InvalidSealedPayloadError,
  isValidGatedObjectPath,
  resolveCanonicalEbookDownload,
  type RuntimeSecrets,
  sealTextWithSecret,
  signAccessTokenWithSecret,
  unsealTextWithSecret,
  verifyAccessTokenWithSecret,
} from './security.js';

export class BackendIamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendIamError';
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

export interface BackendDataStore {
  getEbookConfig(): Promise<CanonicalEbookRecord | null>;
  getResourceById(id: string): Promise<ResourceDoc | null>;
  getArticleById(id: string): Promise<ArticleDoc | null>;
  getSiteSettings(scope: 'public' | 'private'): Promise<SiteSettingsDoc | null>;
  getContentAccess(tokenHash: string): Promise<ContentAccessDoc | null>;
  createContentAccess(entry: ContentAccessDoc): Promise<void>;
  createLead(lead: {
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
  }): Promise<string>;
  createEmailDelivery(entry: {
    recipientEmail: string;
    templateType: string;
    provider: string;
    status: 'sent' | 'unconfigured' | 'failed';
    detail: string;
  }): Promise<void>;
}

export interface BackendStorageStore {
  readFile(objectPath: string): Promise<{ buffer: Buffer; contentType?: string } | null>;
  writeEbookPdf?(buffer: Buffer): Promise<string>;
  readEbookPdf?(objectPath: string): Promise<{ buffer: Buffer; contentType?: string } | null>;
}

export type AdminVerifier = (req: Request) => Promise<{ uid: string; email: string } | null>;

export type EmailDispatcher = (params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  senderName?: string;
  senderEmail?: string;
}) => Promise<{ status: 'sent' | 'unconfigured' | 'failed'; provider: string; detail: string }>;

export interface ApiAppDependencies {
  secrets: RuntimeSecrets;
  adminEmail: string;
  verifyAdminBearer: AdminVerifier;
  dataStore: BackendDataStore;
  storageStore: BackendStorageStore;
  sendEmail?: EmailDispatcher;
}

export type EmailDeliveryStage =
  | 'email_provider_configured'
  | 'email_provider_pending'
  | 'pdf_unavailable'
  | 'email_delivered'
  | 'delivery_failed';

export function getEmailProviderConfig() {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim();

  if (resendKey && (process.env.EMAIL_PROVIDER === 'resend' || !smtpHost)) {
    const senderConfigured = Boolean(emailFrom);
    return {
      configured: senderConfigured,
      provider: 'resend' as const,
      credentialsPresent: true,
      senderConfigured,
    };
  }
  if (smtpHost && smtpUser && smtpPass) {
    const senderConfigured = Boolean(emailFrom || smtpUser);
    return {
      configured: senderConfigured,
      provider: 'smtp' as const,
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

export async function defaultSendEmailViaProvider(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  senderName?: string;
  senderEmail?: string;
}): Promise<{ status: 'sent' | 'unconfigured' | 'failed'; provider: string; detail: string }> {
  const cfg = getEmailProviderConfig();
  if (!cfg.configured) {
    return {
      status: 'unconfigured',
      provider: 'none',
      detail: 'No email provider configured (set RESEND_API_KEY or SMTP_* in server secrets).',
    };
  }

  const fromEmail = (params.senderEmail || process.env.EMAIL_FROM || process.env.SMTP_USER || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  const fromName = (params.senderName || process.env.EMAIL_FROM_NAME || 'John Peter Pelumi')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/[<>]/g, '')
    .trim();
  if (!fromEmail) {
    return {
      status: 'unconfigured',
      provider: cfg.provider,
      detail: 'EMAIL_FROM address is not configured.',
    };
  }

  let formattedFrom = `${fromName} <${fromEmail}>`;
  const angleMatch = /^([^<>]*?)<\s*([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)\s*>$/.exec(fromEmail);
  if (angleMatch) {
    const label = angleMatch[1].trim() || fromName;
    formattedFrom = label ? `${label} <${angleMatch[2]}>` : angleMatch[2];
  } else if (cfg.provider === 'resend' && !/^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(fromEmail)) {
    return {
      status: 'failed',
      provider: 'resend',
      detail:
        'EMAIL_FROM must be a full email address on your verified Resend domain (for example: hello@yourdomain.com), not just a domain name.',
    };
  }

  try {
    if (cfg.provider === 'resend') {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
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
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return { status: 'sent', provider: 'smtp', detail: 'Delivered via configured SMTP server.' };
  } catch (err) {
    return {
      status: 'failed',
      provider: cfg.provider,
      detail: err instanceof Error ? err.message.slice(0, 200) : 'Email delivery error',
    };
  }
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function extractRawVisitorToken(req: Request, allowQueryToken = false): string | null {
  if (allowQueryToken && typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  const headerToken = req.header('X-Access-Token');
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.jpp_access && cookies.jpp_access.trim()) {
    return cookies.jpp_access.trim();
  }
  return null;
}

const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function safeDownloadFilename(rawName: string | undefined, fallback: string): string {
  const cleaned = (rawName || fallback).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140);
  return cleaned || fallback;
}

export function createApiApp(deps: ApiAppDependencies): Express {
  const { secrets, adminEmail, verifyAdminBearer, dataStore, storageStore } = deps;
  const sendEmail = deps.sendEmail || defaultSendEmailViaProvider;

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const rateWindows = new Map<string, { count: number; resetAt: number }>();

  function rateLimit(maxRequests: number, windowMs: number) {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = `${req.ip || 'unknown'}:${req.path}`;
      const now = Date.now();
      if (rateWindows.size > 10000) {
        rateWindows.clear();
      }
      const existing = rateWindows.get(key);
      if (!existing || existing.resetAt < now) {
        rateWindows.set(key, { count: 1, resetAt: now + windowMs });
        return next();
      }
      if (existing.count >= maxRequests) {
        return res.status(429).json({
          error: 'Too many requests from this address. Please wait a minute before trying again.',
        });
      }
      existing.count += 1;
      return next();
    };
  }

  async function verifyAuthorizedVisitor(
    req: Request,
    options: { allowQueryToken?: boolean; expectedScopes: ('gated_content' | 'ebook_download')[] }
  ) {
    const rawToken = extractRawVisitorToken(req, options.allowQueryToken);
    if (!rawToken) return null;
    const decoded = verifyAccessTokenWithSecret(rawToken, secrets.sessionSecret, {
      expectedScopes: options.expectedScopes,
    });
    if (!decoded) return null;

    const tokenHash = hashToken(rawToken);
    const accessDoc = await dataStore.getContentAccess(tokenHash);
    if (!accessDoc || typeof accessDoc.expiresAtMs !== 'number' || accessDoc.expiresAtMs < Date.now()) {
      return null;
    }
    return { decoded, tokenHash, accessDoc };
  }

  function handleBackendError(res: Response, err: unknown, fallbackMsg: string) {
    if (err instanceof BackendIamError) {
      return res.status(503).json({
        error: err.message,
        code: 'BACKEND_UNAVAILABLE',
        leadSaved: false,
      });
    }
    if (err instanceof InvalidSealedPayloadError) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(500).json({ error: fallbackMsg });
  }

  // Live FX Cache (6-hour TTL)
  let fxCache: {
    base: string;
    provider: string;
    rates: Record<string, number>;
    updatedAtIso: string;
    fetchedAtMs: number;
    isFallback: boolean;
  } | null = null;

  app.get('/api/fx/rates', async (req: Request, res: Response) => {
    const base =
      String(req.query.base || 'NGN')
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase()
        .slice(0, 6) || 'NGN';
    const now = Date.now();
    if (fxCache && fxCache.base === base && now - fxCache.fetchedAtMs < 6 * 60 * 60 * 1000) {
      return res.json(fxCache);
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
      return res.json(fxCache);
    } catch {
      if (fxCache && fxCache.base === base) {
        return res.json({ ...fxCache, isFallback: true });
      }
      return res.json({
        base,
        provider: 'Unavailable (NGN reference retained)',
        rates: { [base]: 1 },
        updatedAtIso: '',
        isFallback: true,
      });
    }
  });

  // Content Gating Status
  app.get('/api/access/status', async (req: Request, res: Response) => {
    try {
      const verified = await verifyAuthorizedVisitor(req, {
        expectedScopes: ['gated_content'],
      });
      if (!verified) {
        return res.json({ unlocked: false });
      }
      return res.json({
        unlocked: true,
        expiresAtMs: verified.accessDoc.expiresAtMs,
      });
    } catch {
      return res.json({ unlocked: false });
    }
  });

  const unlockSchema = z.object({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(200),
    durationDays: z.number().int().min(1).max(365).optional(),
    newsletterConsent: z.boolean().default(false),
    honeypot: z.string().optional(),
  });

  app.post('/api/access/unlock', rateLimit(12, 60_000), async (req: Request, res: Response) => {
    const parsed = unlockSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid name and email address.' });
    }
    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      return res.status(400).json({ error: 'Submission rejected.' });
    }

    try {
      const publicSettings = await dataStore.getSiteSettings('public').catch(() => null);
      const configuredDays =
        publicSettings?.unlockDurationDays && publicSettings.unlockDurationDays >= 1
          ? Math.min(365, Math.floor(publicSettings.unlockDurationDays))
          : 30;
      const effectiveDays = Math.min(configuredDays, parsed.data.durationDays ?? configuredDays);

      const now = Date.now();
      const maxAgeMs = effectiveDays * 24 * 60 * 60 * 1000;
      const expiresAtMs = now + maxAgeMs;
      const token = signAccessTokenWithSecret(
        {
          scope: 'gated_content',
          sub: crypto.createHash('sha256').update(parsed.data.email.toLowerCase()).digest('hex').slice(0, 24),
          iat: now,
          exp: expiresAtMs,
        },
        secrets.sessionSecret
      );
      const tokenHash = hashToken(token);

      await dataStore.createContentAccess({
        tokenHash,
        email: parsed.data.email.toLowerCase().slice(0, 200),
        expiresAtMs,
      });

      const isHttps = req.secure || req.header('x-forwarded-proto') === 'https';
      const cookieFlags = [
        `jpp_access=${encodeURIComponent(token)}`,
        'Path=/',
        `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
        'HttpOnly',
        isHttps ? 'Secure; SameSite=None; Partitioned' : 'SameSite=Lax',
      ].join('; ');
      res.setHeader('Set-Cookie', cookieFlags);

      return res.json({
        unlocked: true,
        token,
        expiresAtMs,
      });
    } catch (err) {
      return handleBackendError(res, err, 'Unable to activate content access right now.');
    }
  });

  app.post('/api/access/unseal', async (req: Request, res: Response) => {
    const sealedPayload = String(req.body?.sealedPayload || '');
    if (!sealedPayload) return res.json({ plaintext: '' });

    try {
      const admin = await verifyAdminBearer(req);
      const visitor = admin
        ? null
        : await verifyAuthorizedVisitor(req, { expectedScopes: ['gated_content'] });

      if (!admin && !visitor) {
        return res
          .status(401)
          .json({ error: 'Your content access has expired or has not been unlocked yet.' });
      }

      const plaintext = unsealTextWithSecret(sealedPayload, secrets.contentSealSecret);
      if (!admin && isValidGatedObjectPath(plaintext)) {
        return res
          .status(403)
          .json({ error: 'Private storage paths cannot be exposed directly.' });
      }
      return res.json({ plaintext });
    } catch (err) {
      return handleBackendError(res, err, 'Unable to unseal protected content.');
    }
  });

  // Admin Private eBook PDF Upload Endpoint
  app.post(
    '/api/admin/ebook/upload',
    express.raw({ type: 'application/pdf', limit: '25mb' }),
    async (req: Request, res: Response) => {
      try {
        const admin = await verifyAdminBearer(req);
        if (!admin) return res.status(403).json({ error: 'Administrator verification required.' });

        if (!Buffer.isBuffer(req.body) || req.body.length < 5) {
          return res.status(400).json({ error: 'Please upload a valid non-empty PDF file.' });
        }

        const header = req.body.subarray(0, 5).toString('ascii');
        if (header !== '%PDF-') {
          return res.status(400).json({ error: 'Uploaded file must be a valid PDF document.' });
        }

        if (!storageStore.writeEbookPdf) {
          throw new BackendIamError('Private eBook PDF storage is not configured on this server.');
        }

        const objectPath = await storageStore.writeEbookPdf(req.body);
        return res.status(201).json({ objectPath });
      } catch (err) {
        return handleBackendError(res, err, 'Failed to upload eBook PDF.');
      }
    }
  );

  // Admin Content Sealing Endpoint
  app.post('/api/admin/seal', async (req: Request, res: Response) => {
    try {
      const admin = await verifyAdminBearer(req);
      if (!admin) return res.status(403).json({ error: 'Administrator verification required.' });
      const plaintext = String(req.body?.plaintext || '');
      if (!plaintext) {
        return res.status(400).json({ error: 'Content to seal cannot be empty.' });
      }
      return res.json({
        sealedPayload: sealTextWithSecret(plaintext, secrets.contentSealSecret),
      });
    } catch (err) {
      return handleBackendError(res, err, 'Failed to seal content.');
    }
  });

  // Secure eBook Request & Canonical Delivery Endpoint (ignores client sealedPdfUrl/sender fields)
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

  app.post('/api/ebook/request', rateLimit(8, 60_000), async (req: Request, res: Response) => {
    const parsed = ebookRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid name and email address.' });
    }
    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      return res.status(400).json({ error: 'Submission rejected.' });
    }

    try {
      const [ebookDoc, privateSettings, publicSettings] = await Promise.all([
        dataStore.getEbookConfig(),
        dataStore.getSiteSettings('private').catch(() => null),
        dataStore.getSiteSettings('public').catch(() => null),
      ]);

      let canonical: { objectPath: string; title: string; fileName: string } | null = null;
      let readinessIssue: string | null = null;

      try {
        canonical = resolveCanonicalEbookDownload(ebookDoc, secrets.contentSealSecret);
      } catch (err) {
        readinessIssue =
          err instanceof InvalidSealedPayloadError
            ? 'eBook configuration contains an invalid asset reference.'
            : 'eBook PDF file is pending upload by the administrator';
      }

      if (!canonical) {
        const providerInfo = getEmailProviderConfig();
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

        return res.json({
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

      const downloadToken = signAccessTokenWithSecret(
        {
          scope: 'ebook_download',
          sub: crypto.createHash('sha256').update(parsed.data.email.toLowerCase()).digest('hex').slice(0, 24),
          iat: now,
          exp: expiresAtMs,
        },
        secrets.sessionSecret
      );
      const tokenHash = hashToken(downloadToken);

      await dataStore.createContentAccess({
        tokenHash,
        email: parsed.data.email.toLowerCase().slice(0, 200),
        expiresAtMs,
      });

      const baseUrl = buildSafeBaseUrl(
        process.env.APP_URL,
        req.header('x-forwarded-proto') || req.protocol,
        req.get('host')
      );
      const downloadPath = `/api/ebook/download?token=${encodeURIComponent(downloadToken)}`;
      const downloadUrl = `${baseUrl}${downloadPath}`;

      const canonicalSenderName =
        privateSettings?.emailSenderName?.trim() || process.env.EMAIL_FROM_NAME || 'John Peter Pelumi';
      const canonicalSenderEmail =
        privateSettings?.emailSenderAddress?.trim() ||
        process.env.EMAIL_FROM ||
        publicSettings?.contactEmail?.trim() ||
        '';

      const firstName = parsed.data.name.split(/\s+/)[0];
      const safeName = escapeHtml(firstName);
      const safeTitle = escapeHtml(canonical.title);
      const safeDownloadUrl = escapeHtml(downloadUrl);

      const emailRes = await sendEmail({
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

      await Promise.all([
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

      return res.json({
        ...emailRes,
        deliveryStage,
        leadSaved: true,
        downloadPath,
      });
    } catch (err) {
      return handleBackendError(res, err, 'Unable to process eBook request right now.');
    }
  });

  // Backend-Controlled eBook PDF Streaming Download
  app.get('/api/ebook/download', async (req: Request, res: Response) => {
    try {
      const admin = await verifyAdminBearer(req);
      const visitor = admin
        ? null
        : await verifyAuthorizedVisitor(req, {
            allowQueryToken: true,
            expectedScopes: ['ebook_download', 'gated_content'],
          });

      if (!admin && !visitor) {
        return res
          .status(401)
          .json({ error: 'Valid authorization or unexpired eBook access token is required.' });
      }

      const ebookDoc = await dataStore.getEbookConfig();
      if (!ebookDoc || (!ebookDoc.published && !admin) || !ebookDoc.pdfReady || !ebookDoc.sealedPdfUrl) {
        return res.status(404).json({ error: 'eBook PDF is not available for download yet.' });
      }

      const objectPath = unsealTextWithSecret(ebookDoc.sealedPdfUrl, secrets.contentSealSecret);
      if (!isValidGatedObjectPath(objectPath)) {
        return res.status(400).json({ error: 'Invalid gated storage reference.' });
      }

      let fileData: { buffer: Buffer; contentType?: string } | null = null;
      if (storageStore.readEbookPdf) {
        try {
          fileData = await storageStore.readEbookPdf(objectPath);
        } catch (ebookStorageErr) {
          fileData = await storageStore.readFile(objectPath).catch(() => null);
          if (!fileData) throw ebookStorageErr;
        }
      }
      if (!fileData) {
        fileData = await storageStore.readFile(objectPath);
      }
      if (!fileData || !fileData.buffer || fileData.buffer.length === 0) {
        return res.status(404).json({ error: 'Stored PDF file could not be found.' });
      }

      const fileName = safeDownloadFilename(
        ebookDoc.pdfFileName,
        'Student_Digital_Starter_Pack.pdf'
      );
      res.setHeader('Content-Type', fileData.contentType || 'application/pdf');
      res.setHeader('Content-Length', String(fileData.buffer.length));
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(fileData.buffer);
    } catch (err) {
      return handleBackendError(res, err, 'Failed to stream eBook PDF.');
    }
  });

  // Backend-Controlled Gated Resource Download
  app.get('/api/resources/:resourceId/download', async (req: Request, res: Response) => {
    const resourceId = String(req.params.resourceId || '');
    if (!VALID_DOC_ID_REGEX.test(resourceId)) {
      return res.status(400).json({ error: 'Invalid resource identifier.' });
    }

    try {
      const admin = await verifyAdminBearer(req);
      const resource = await dataStore.getResourceById(resourceId);
      if (!resource || (!resource.published && !admin)) {
        return res.status(404).json({ error: 'Resource not found.' });
      }

      if (resource.isGated !== false && !admin) {
        const visitor = await verifyAuthorizedVisitor(req, {
          expectedScopes: ['gated_content'],
        });
        if (!visitor) {
          return res
            .status(401)
            .json({ error: 'Your 30-day access has expired or has not been unlocked yet.' });
        }
      }

      if (!resource.sealedFileUrl) {
        return res.status(404).json({ error: 'No downloadable file uploaded for this resource yet.' });
      }

      const objectPath = unsealTextWithSecret(resource.sealedFileUrl, secrets.contentSealSecret);
      if (!isValidGatedObjectPath(objectPath)) {
        return res.status(400).json({ error: 'Invalid resource storage path.' });
      }

      const fileData = await storageStore.readFile(objectPath);
      if (!fileData || !fileData.buffer || fileData.buffer.length === 0) {
        return res.status(404).json({ error: 'Stored resource file could not be found.' });
      }

      const fileName = safeDownloadFilename(resource.fileName, 'resource-file.pdf');
      res.setHeader('Content-Type', fileData.contentType || 'application/octet-stream');
      res.setHeader('Content-Length', String(fileData.buffer.length));
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(fileData.buffer);
    } catch (err) {
      return handleBackendError(res, err, 'Unable to download resource.');
    }
  });

  // Backend-Controlled Gated Article Attachment Download
  app.get('/api/articles/:articleId/attachment', async (req: Request, res: Response) => {
    const articleId = String(req.params.articleId || '');
    if (!VALID_DOC_ID_REGEX.test(articleId)) {
      return res.status(400).json({ error: 'Invalid article identifier.' });
    }

    try {
      const admin = await verifyAdminBearer(req);
      const article = await dataStore.getArticleById(articleId);
      if (!article || (!article.published && !admin)) {
        return res.status(404).json({ error: 'Article not found.' });
      }

      if (article.isGated !== false && !admin) {
        const visitor = await verifyAuthorizedVisitor(req, {
          expectedScopes: ['gated_content'],
        });
        if (!visitor) {
          return res
            .status(401)
            .json({ error: 'Your 30-day access has expired or has not been unlocked yet.' });
        }
      }

      if (!article.sealedAttachmentUrl) {
        return res.status(404).json({ error: 'No attachment uploaded for this article.' });
      }

      const objectPath = unsealTextWithSecret(
        article.sealedAttachmentUrl,
        secrets.contentSealSecret
      );
      if (!isValidGatedObjectPath(objectPath)) {
        return res.status(400).json({ error: 'Invalid attachment storage path.' });
      }

      const fileData = await storageStore.readFile(objectPath);
      if (!fileData || !fileData.buffer || fileData.buffer.length === 0) {
        return res.status(404).json({ error: 'Stored attachment file could not be found.' });
      }

      const fileName = safeDownloadFilename(article.attachmentName, 'article-attachment.pdf');
      res.setHeader('Content-Type', fileData.contentType || 'application/octet-stream');
      res.setHeader('Content-Length', String(fileData.buffer.length));
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(fileData.buffer);
    } catch (err) {
      return handleBackendError(res, err, 'Unable to download article attachment.');
    }
  });

  // Enquiry Notification Endpoint
  const enquirySchema = z.object({
    fullName: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(200),
    whatsapp: z.string().max(40).optional(),
    category: z.string().trim().min(1).max(80),
    message: z.string().trim().min(5).max(3000),
    honeypot: z.string().optional(),
  });

  app.post('/api/enquiries/notify', rateLimit(8, 60_000), async (req: Request, res: Response) => {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required enquiry fields.' });
    }
    if (parsed.data.honeypot && parsed.data.honeypot.trim().length > 0) {
      return res.status(400).json({ error: 'Submission rejected.' });
    }

    try {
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
      const emailRes = await sendEmail({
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

      return res.json({
        rateLimitOk: true,
        emailStatus: emailRes.status,
        detail: emailRes.detail,
      });
    } catch (err) {
      return handleBackendError(res, err, 'Unable to send enquiry notification.');
    }
  });

  // Translation Adapter Endpoint
  app.post('/api/translate', rateLimit(20, 60_000), async (req: Request, res: Response) => {
    const targetLanguage = String(req.body?.targetLanguage || 'en').slice(0, 12);
    const texts = req.body?.texts as Record<string, string> | undefined;
    const apiKey = process.env.TRANSLATION_API_KEY?.trim();

    if (!apiKey || !texts || typeof texts !== 'object' || targetLanguage === 'en') {
      return res.json({
        configured: false,
        provider: 'none',
        translations: {},
      });
    }

    try {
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
      return res.json({
        configured: true,
        provider: 'google-cloud-translate',
        translations: out,
      });
    } catch {
      return res.json({
        configured: false,
        provider: 'error-fallback',
        translations: {},
      });
    }
  });

  // Admin-Protected Integrations Status & Email Test
  app.get('/api/admin/integrations-status', async (req: Request, res: Response) => {
    try {
      const admin = await verifyAdminBearer(req);
      if (!admin) return res.status(403).json({ error: 'Administrator verification required.' });

      const emailCfg = getEmailProviderConfig();
      const googleAdsConfigured = Boolean(
        process.env.GOOGLE_ADS_DEVELOPER_TOKEN &&
          process.env.GOOGLE_ADS_CLIENT_ID &&
          process.env.GOOGLE_ADS_REFRESH_TOKEN &&
          process.env.GOOGLE_ADS_CUSTOMER_ID
      );
      const metaCapiConfigured = Boolean(
        process.env.META_PIXEL_ID && process.env.META_CAPI_ACCESS_TOKEN
      );

      return res.json({
        ga4: {
          configured: Boolean(process.env.GA4_MEASUREMENT_ID),
          measurementIdPresent: Boolean(process.env.GA4_MEASUREMENT_ID),
        },
        googleAds: {
          configured: googleAdsConfigured,
          note: googleAdsConfigured
            ? 'Google Ads OAuth credentials present.'
            : 'Google Ads API not connected. Add GOOGLE_ADS_* credentials in server environment to import campaign spend and impressions.',
          campaigns: [],
        },
        metaCapi: {
          configured: metaCapiConfigured,
          note: metaCapiConfigured
            ? 'Meta Conversions API token present.'
            : 'Meta Marketing API not connected. Add META_PIXEL_ID and META_CAPI_ACCESS_TOKEN in server environment to import Meta ad spend.',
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
          appUrlConfigured: Boolean(process.env.APP_URL?.trim()),
        },
        translationProvider: {
          configured: Boolean(process.env.TRANSLATION_API_KEY),
          provider: process.env.TRANSLATION_API_KEY ? 'google-cloud-translate' : 'none',
        },
      });
    } catch (err) {
      return handleBackendError(res, err, 'Failed to read integration status.');
    }
  });

  app.post('/api/admin/email-test', async (req: Request, res: Response) => {
    try {
      const admin = await verifyAdminBearer(req);
      if (!admin) return res.status(403).json({ error: 'Administrator verification required.' });

      const emailCfg = getEmailProviderConfig();
      if (!emailCfg.configured) {
        return res.json({
          status: 'unconfigured',
          deliveryStage: 'email_provider_pending' as EmailDeliveryStage,
          provider: emailCfg.provider,
          detail:
            'Email provider credentials or EMAIL_FROM are still pending configuration. No email was dispatched.',
        });
      }

      const ebookDoc = await dataStore.getEbookConfig().catch(() => null);
      let canonicalReady = false;
      try {
        canonicalReady = Boolean(resolveCanonicalEbookDownload(ebookDoc, secrets.contentSealSecret));
      } catch {
        canonicalReady = false;
      }

      if (!canonicalReady) {
        return res.json({
          status: 'unconfigured',
          deliveryStage: 'pdf_unavailable' as EmailDeliveryStage,
          provider: emailCfg.provider,
          detail:
            'Email provider credentials are present, but outbound eBook delivery emails remain paused until the PDF is uploaded to secure Firebase Storage.',
        });
      }

      const to = String(req.body?.to || admin.email).trim();
      const result = await sendEmail({
        to,
        subject: 'JPP Platform Email Delivery Test',
        text: 'This is a test message confirming your outbound email provider configuration.',
        html: '<p>This is a test message confirming your outbound email provider configuration.</p>',
      });
      return res.json({
        ...result,
        deliveryStage: (result.status === 'sent'
          ? 'email_delivered'
          : result.status === 'unconfigured'
          ? 'email_provider_pending'
          : 'delivery_failed') as EmailDeliveryStage,
      });
    } catch (err) {
      return handleBackendError(res, err, 'Unable to verify outbound email delivery.');
    }
  });

  // Dynamic XML Sitemap & robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = buildSafeBaseUrl(
      process.env.APP_URL,
      req.header('x-forwarded-proto') || req.protocol,
      req.get('host')
    );
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = buildSafeBaseUrl(
      process.env.APP_URL,
      req.header('x-forwarded-proto') || req.protocol,
      req.get('host')
    );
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
    res.type('application/xml').send(xml);
  });

  // Guarantee /api/* never returns HTML or empty responses on unknown paths or JSON parse errors
  app.use('/api', (_req: Request, res: Response) => {
    return res.status(404).json({ error: 'Requested API endpoint does not exist.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      return next(err);
    }
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
    return handleBackendError(res, err, 'Unexpected API server error.');
  });

  return app;
}
