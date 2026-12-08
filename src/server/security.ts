import crypto from 'crypto';

export class MissingProductionSecretError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MissingProductionSecretError';
  }
}

export class InvalidSealedPayloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSealedPayloadError';
  }
}

export interface RuntimeSecrets {
  isProduction: boolean;
  sessionSecret: string;
  contentSealSecret: string;
  usingDevFallbackSession: boolean;
  usingDevFallbackSeal: boolean;
}

const MIN_SECRET_LENGTH = 32;

export function resolveRuntimeSecrets(env: {
  nodeEnv?: string;
  sessionSecret?: string;
  contentSealSecret?: string;
}): RuntimeSecrets {
  const isProduction = env.nodeEnv === 'production';
  const rawSession = (env.sessionSecret || '').trim();
  const rawSeal = (env.contentSealSecret || '').trim();

  if (isProduction) {
    const missing: string[] = [];
    if (!rawSession || rawSession.length < MIN_SECRET_LENGTH) {
      missing.push('SESSION_SECRET (min 32 characters)');
    }
    if (!rawSeal || rawSeal.length < MIN_SECRET_LENGTH) {
      missing.push('CONTENT_SEAL_SECRET (min 32 characters)');
    }
    if (missing.length > 0) {
      throw new MissingProductionSecretError(
        `Missing required production secret configuration: ${missing.join(', ')}.`
      );
    }
  }

  return {
    isProduction,
    sessionSecret: rawSession || crypto.randomBytes(32).toString('hex'),
    contentSealSecret: rawSeal || crypto.randomBytes(32).toString('hex'),
    usingDevFallbackSession: !rawSession,
    usingDevFallbackSeal: !rawSeal,
  };
}

export function sealTextWithSecret(plaintext: string, contentSealSecret: string): string {
  if (!contentSealSecret || contentSealSecret.length < MIN_SECRET_LENGTH) {
    throw new MissingProductionSecretError('CONTENT_SEAL_SECRET is not properly configured.');
  }
  const key = crypto.createHash('sha256').update(contentSealSecret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `aes1:${iv.toString('base64url')}:${tag.toString('base64url')}:${enc.toString('base64url')}`;
}

export function unsealTextWithSecret(sealed: string, contentSealSecret: string): string {
  if (!sealed) return '';
  if (!contentSealSecret || contentSealSecret.length < MIN_SECRET_LENGTH) {
    throw new MissingProductionSecretError('CONTENT_SEAL_SECRET is not properly configured.');
  }
  if (!sealed.startsWith('aes1:')) {
    throw new InvalidSealedPayloadError(
      'Protected content must be stored as valid authenticated aes1 ciphertext.'
    );
  }
  const parts = sealed.split(':');
  if (parts.length !== 4 || !parts[1] || !parts[2] || !parts[3]) {
    throw new InvalidSealedPayloadError('Malformed sealed ciphertext envelope.');
  }
  const [, ivB64, tagB64, dataB64] = parts;
  try {
    const key = crypto.createHash('sha256').update(contentSealSecret).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    const out = Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64url')),
      decipher.final(),
    ]);
    return out.toString('utf8');
  } catch {
    throw new InvalidSealedPayloadError('Failed to verify sealed payload integrity.');
  }
}

export function isValidGatedObjectPath(objectPath: string): boolean {
  if (typeof objectPath !== 'string') return false;
  const trimmed = objectPath.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (
    trimmed.includes('..') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return false;
  }
  return /^gated\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/[a-zA-Z0-9._-]+$/.test(trimmed);
}

export type AccessTokenScope = 'gated_content' | 'ebook_download';

export interface AccessTokenPayload {
  scope: AccessTokenScope;
  sub: string;
  exp: number;
  iat: number;
  leadId?: string;
}

export function signAccessTokenWithSecret(
  payload: AccessTokenPayload,
  sessionSecret: string
): string {
  if (!sessionSecret || sessionSecret.length < MIN_SECRET_LENGTH) {
    throw new MissingProductionSecretError('SESSION_SECRET is not properly configured.');
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAccessTokenWithSecret(
  token: string | null | undefined,
  sessionSecret: string,
  options?: { expectedScopes?: AccessTokenScope[]; nowMs?: number }
): AccessTokenPayload | null {
  if (!token || typeof token !== 'string' || !sessionSecret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', sessionSecret)
    .update(encoded)
    .digest('base64url');

  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as AccessTokenPayload;
    const nowMs = options?.nowMs ?? Date.now();
    if (!decoded.exp || typeof decoded.exp !== 'number' || decoded.exp < nowMs) {
      return null;
    }
    if (decoded.scope !== 'gated_content' && decoded.scope !== 'ebook_download') {
      return null;
    }
    if (options?.expectedScopes && !options.expectedScopes.includes(decoded.scope)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface CanonicalEbookRecord {
  title?: string;
  pdfFileName?: string;
  sealedPdfUrl?: string;
  pdfReady?: boolean;
  published?: boolean;
}

export function resolveCanonicalEbookDownload(
  ebookRecord: CanonicalEbookRecord | null | undefined,
  contentSealSecret: string
): { objectPath: string; title: string; fileName: string } {
  if (!ebookRecord || !ebookRecord.published || !ebookRecord.pdfReady || !ebookRecord.sealedPdfUrl) {
    throw new Error('eBook PDF file is pending upload or publication by the administrator.');
  }
  const objectPath = unsealTextWithSecret(ebookRecord.sealedPdfUrl, contentSealSecret);
  if (!isValidGatedObjectPath(objectPath)) {
    throw new InvalidSealedPayloadError(
      'Canonical eBook record does not reference a valid private Storage object path.'
    );
  }
  const rawName = (ebookRecord.pdfFileName || 'Student_Digital_Starter_Pack.pdf').replace(
    /[^a-zA-Z0-9._-]/g,
    '_'
  );
  const fileName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
  return {
    objectPath,
    title: ebookRecord.title || 'Student Digital Starter Pack',
    fileName,
  };
}

export function buildSafeBaseUrl(
  appUrlEnv: string | undefined,
  protocol: string,
  hostHeader: string | undefined
): string {
  const configured = (appUrlEnv || '').trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to sanitized host header
    }
  }
  const safeHost = (hostHeader || 'localhost:3000').replace(/[^a-zA-Z0-9.:-]/g, '');
  const safeProto = protocol === 'https' ? 'https' : 'http';
  return `${safeProto}://${safeHost}`;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
