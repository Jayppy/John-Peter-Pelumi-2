const MIN_SECRET_LENGTH = 32;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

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

export type AccessTokenScope = 'gated_content' | 'ebook_download';

export interface AccessTokenPayload {
  scope: AccessTokenScope;
  sub: string;
  exp: number;
  iat: number;
  leadId?: string;
}

export interface CanonicalEbookRecord {
  title?: string;
  pdfFileName?: string;
  sealedPdfUrl?: string;
  pdfReady?: boolean;
  published?: boolean;
}

export function resolveWorkerSecrets(env: {
  NODE_ENV?: string;
  WORKER_ENV?: string;
  SESSION_SECRET?: string;
  CONTENT_SEAL_SECRET?: string;
}): RuntimeSecrets {
  const isProduction = env.WORKER_ENV !== 'development' && env.NODE_ENV !== 'development';
  const rawSession = (env.SESSION_SECRET || '').trim();
  const rawSeal = (env.CONTENT_SEAL_SECRET || '').trim();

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

  const fallbackBytes = () => {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  };

  return {
    isProduction,
    sessionSecret: rawSession || fallbackBytes(),
    contentSealSecret: rawSeal || fallbackBytes(),
    usingDevFallbackSession: !rawSession,
    usingDevFallbackSeal: !rawSeal,
  };
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

async function importAesKey(secret: string, usage: KeyUsage[]): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(secret));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, usage);
}

async function importHmacKey(secret: string, usage: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    usage
  );
}

export async function sealTextWithSecretEdge(
  plaintext: string,
  contentSealSecret: string
): Promise<string> {
  if (!contentSealSecret || contentSealSecret.length < MIN_SECRET_LENGTH) {
    throw new MissingProductionSecretError('CONTENT_SEAL_SECRET is not properly configured.');
  }
  const key = await importAesKey(contentSealSecret, ['encrypt']);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv), tagLength: 128 },
      key,
      encoder.encode(plaintext)
    )
  );
  // WebCrypto AES-GCM appends the 16-byte authentication tag at the end
  const ciphertext = encrypted.subarray(0, encrypted.length - 16);
  const tag = encrypted.subarray(encrypted.length - 16);
  return `aes1:${bytesToBase64Url(iv)}:${bytesToBase64Url(tag)}:${bytesToBase64Url(ciphertext)}`;
}

export async function unsealTextWithSecretEdge(
  sealed: string,
  contentSealSecret: string
): Promise<string> {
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
    const iv = base64UrlToBytes(ivB64);
    const tag = base64UrlToBytes(tagB64);
    const ciphertext = base64UrlToBytes(dataB64);
    const combined = new Uint8Array(ciphertext.length + tag.length);
    combined.set(ciphertext, 0);
    combined.set(tag, ciphertext.length);

    const key = await importAesKey(contentSealSecret, ['decrypt']);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv), tagLength: 128 },
      key,
      toArrayBuffer(combined)
    );
    return decoder.decode(decrypted);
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

export async function signAccessTokenWithSecretEdge(
  payload: AccessTokenPayload,
  sessionSecret: string
): Promise<string> {
  if (!sessionSecret || sessionSecret.length < MIN_SECRET_LENGTH) {
    throw new MissingProductionSecretError('SESSION_SECRET is not properly configured.');
  }
  const encoded = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(sessionSecret, ['sign']);
  const sigBytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(encoded)));
  return `${encoded}.${bytesToBase64Url(sigBytes)}`;
}

export async function verifyAccessTokenWithSecretEdge(
  token: string | null | undefined,
  sessionSecret: string,
  options?: { expectedScopes?: AccessTokenScope[]; nowMs?: number }
): Promise<AccessTokenPayload | null> {
  if (!token || typeof token !== 'string' || !sessionSecret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const key = await importHmacKey(sessionSecret, ['verify']);
    const sigBytes = base64UrlToBytes(sig);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      toArrayBuffer(sigBytes),
      encoder.encode(encoded)
    );
    if (!valid) return null;

    const decoded = JSON.parse(decoder.decode(base64UrlToBytes(encoded))) as AccessTokenPayload;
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

export async function resolveCanonicalEbookDownloadEdge(
  ebookRecord: CanonicalEbookRecord | null | undefined,
  contentSealSecret: string
): Promise<{ objectPath: string; title: string; fileName: string }> {
  if (!ebookRecord || !ebookRecord.published || !ebookRecord.pdfReady || !ebookRecord.sealedPdfUrl) {
    throw new Error('eBook PDF file is pending upload or publication by the administrator.');
  }
  const objectPath = await unsealTextWithSecretEdge(ebookRecord.sealedPdfUrl, contentSealSecret);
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
