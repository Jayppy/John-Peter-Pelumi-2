import { auth } from '../config/firebase';
import type { ExchangeRateData } from '../types/platform';

let inMemoryUnlockToken: string | null = null;

export function setMemoryUnlockToken(token: string | null): void {
  inMemoryUnlockToken = token;
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function getVisitorAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (inMemoryUnlockToken) {
    headers['X-Access-Token'] = inMemoryUnlockToken;
  }
  return headers;
}

async function safeReadJson<T>(res: Response, fallbackError: string): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();

  if (!trimmed) {
    throw new Error(
      res.ok
        ? 'The server returned an empty response instead of valid data.'
        : `${fallbackError} (HTTP ${res.status || 'network error'}).`
    );
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    if (!res.ok) {
      throw new Error(`${fallbackError} (HTTP ${res.status}).`);
    }
    throw new Error('The server returned an unexpected response format instead of JSON.');
  }
}

export async function fetchExchangeRates(base = 'NGN'): Promise<ExchangeRateData> {
  const res = await fetch(`/api/fx/rates?base=${encodeURIComponent(base)}`);
  if (!res.ok) {
    throw new Error('Exchange rate service unavailable');
  }
  return safeReadJson<ExchangeRateData>(res, 'Exchange rate service unavailable');
}

export async function checkAccessStatus(): Promise<{
  unlocked: boolean;
  expiresAtMs?: number;
  emailHint?: string;
}> {
  const res = await fetch('/api/access/status', {
    credentials: 'include',
    headers: getVisitorAuthHeaders(),
  });
  if (!res.ok) return { unlocked: false };
  try {
    return await safeReadJson<{
      unlocked: boolean;
      expiresAtMs?: number;
      emailHint?: string;
    }>(res, 'Could not verify access status');
  } catch {
    return { unlocked: false };
  }
}

export async function unlockGatedContent(payload: {
  name: string;
  email: string;
  durationDays: number;
  newsletterConsent: boolean;
  honeypot?: string;
}): Promise<{
  unlocked: boolean;
  token: string;
  expiresAtMs: number;
}> {
  const res = await fetch('/api/access/unlock', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await safeReadJson<{
    unlocked: boolean;
    token: string;
    expiresAtMs: number;
    error?: string;
  }>(res, 'Could not unlock content');
  if (!res.ok) throw new Error(data.error || 'Could not unlock content');
  if (data.token) {
    setMemoryUnlockToken(data.token);
  }
  return data;
}

export async function unsealProtectedContent(sealedPayload: string, asAdmin = false): Promise<string> {
  if (!sealedPayload) return '';
  const headers = asAdmin ? await getAdminAuthHeaders() : getVisitorAuthHeaders();
  const res = await fetch('/api/access/unseal', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({ sealedPayload }),
  });
  const data = await safeReadJson<{ plaintext?: string; error?: string }>(
    res,
    'Content requires valid unlock'
  );
  if (!res.ok) throw new Error(data.error || 'Content requires valid unlock');
  return data.plaintext || '';
}

async function triggerAuthorizedDownload(
  endpoint: string,
  fallbackFilename: string,
  asAdmin = false
): Promise<void> {
  const headers: Record<string, string> = {};
  if (asAdmin && auth.currentUser) {
    const idToken = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
  } else if (inMemoryUnlockToken) {
    headers['X-Access-Token'] = inMemoryUnlockToken;
  }

  const res = await fetch(endpoint, {
    method: 'GET',
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    let message = 'Download authorization failed or access expired.';
    try {
      const errPayload = await safeReadJson<{ error?: string }>(res, message);
      if (errPayload.error) message = errPayload.error;
    } catch (err) {
      if (err instanceof Error && err.message) message = err.message;
    }
    throw new Error(message);
  }

  const contentType = (res.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const payload = await safeReadJson<{ error?: string }>(res, 'Download could not be completed');
    throw new Error(payload.error || 'Server returned a status notice instead of the PDF file.');
  }
  if (contentType.includes('text/html')) {
    throw new Error('Download endpoint returned an HTML page instead of the stored file.');
  }

  const blob = await res.blob();
  if (blob.size === 0) {
    throw new Error('The downloaded file was empty (0 bytes). Please re-upload and try again.');
  }

  const disp = res.headers.get('Content-Disposition') || '';
  const match = /filename="([^"]+)"/.exec(disp);
  const filename = match?.[1] || fallbackFilename;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function downloadAuthorizedResource(
  resourceId: string,
  fallbackFilename = 'resource.pdf',
  asAdmin = false
): Promise<void> {
  return triggerAuthorizedDownload(
    `/api/resources/${encodeURIComponent(resourceId)}/download`,
    fallbackFilename,
    asAdmin
  );
}

export async function downloadAuthorizedArticleAttachment(
  articleId: string,
  fallbackFilename = 'attachment.pdf',
  asAdmin = false
): Promise<void> {
  return triggerAuthorizedDownload(
    `/api/articles/${encodeURIComponent(articleId)}/attachment`,
    fallbackFilename,
    asAdmin
  );
}

export async function downloadAdminEbookPdf(fallbackFilename = 'Student_Digital_Starter_Pack.pdf'): Promise<void> {
  return triggerAuthorizedDownload('/api/ebook/download', fallbackFilename, true);
}

export async function uploadAdminEbookPdf(file: File): Promise<string> {
  const headers = await getAdminAuthHeaders();
  headers['Content-Type'] = 'application/pdf';

  const res = await fetch('/api/admin/ebook/upload', {
    method: 'POST',
    headers,
    body: file,
  });

  const data = await safeReadJson<{ objectPath?: string; error?: string }>(
    res,
    'Failed to upload eBook PDF'
  );

  if (!res.ok || !data.objectPath) {
    throw new Error(data.error || 'Failed to upload eBook PDF.');
  }

  return data.objectPath;
}

export async function sealContentAdmin(plaintext: string): Promise<string> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/admin/seal', {
    method: 'POST',
    headers,
    body: JSON.stringify({ plaintext }),
  });
  const data = await safeReadJson<{ sealedPayload?: string; error?: string }>(
    res,
    'Failed to seal content'
  );
  if (!res.ok || !data.sealedPayload) {
    throw new Error(data.error || 'Failed to seal content');
  }
  return data.sealedPayload;
}

export class BackendConfigurationError extends Error {
  readonly code: string;
  readonly leadSaved: boolean;

  constructor(message: string, code = 'BACKEND_UNAVAILABLE', leadSaved = false) {
    super(message);
    this.name = 'BackendConfigurationError';
    this.code = code;
    this.leadSaved = leadSaved;
  }
}

export type EbookDeliveryStage =
  | 'email_provider_configured'
  | 'email_provider_pending'
  | 'pdf_unavailable'
  | 'email_delivered'
  | 'delivery_failed';

export async function requestEbookEmailDelivery(payload: {
  name: string;
  email: string;
  newsletterConsent: boolean;
  campaign?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  honeypot?: string;
}): Promise<{
  status: 'sent' | 'unconfigured' | 'failed';
  deliveryStage?: EbookDeliveryStage;
  provider: string;
  detail: string;
  leadId?: string;
  leadSaved?: boolean;
  downloadPath?: string;
}> {
  const res = await fetch('/api/ebook/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await safeReadJson<{
    status: 'sent' | 'unconfigured' | 'failed';
    deliveryStage?: EbookDeliveryStage;
    provider: string;
    detail: string;
    leadId?: string;
    leadSaved?: boolean;
    downloadPath?: string;
    code?: string;
    error?: string;
  }>(res, 'Failed to submit eBook request');
  if (!res.ok) {
    if (res.status === 503 || data.code === 'BACKEND_UNAVAILABLE') {
      throw new BackendConfigurationError(
        data.error || 'Lead storage is pending Firebase Admin IAM configuration.',
        data.code || 'BACKEND_UNAVAILABLE',
        Boolean(data.leadSaved)
      );
    }
    throw new Error(data.error || 'Failed to submit eBook request');
  }
  return data;
}

export async function sendEnquiryNotification(payload: {
  fullName: string;
  email: string;
  whatsapp?: string;
  category: string;
  message: string;
  honeypot?: string;
}): Promise<{
  rateLimitOk: boolean;
  emailStatus: 'sent' | 'unconfigured' | 'failed';
  detail: string;
}> {
  const res = await fetch('/api/enquiries/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await safeReadJson<{
    rateLimitOk: boolean;
    emailStatus: 'sent' | 'unconfigured' | 'failed';
    detail: string;
    error?: string;
  }>(res, 'Enquiry submission blocked');
  if (!res.ok) throw new Error(data.error || 'Enquiry submission blocked');
  return data;
}

export async function translateStringsApi(
  targetLanguage: string,
  texts: Record<string, string>
): Promise<{
  configured: boolean;
  provider: string;
  translations: Record<string, string>;
}> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetLanguage, texts }),
  });
  const data = await safeReadJson<{
    configured: boolean;
    provider: string;
    translations: Record<string, string>;
    error?: string;
  }>(res, 'Translation request failed');
  if (!res.ok) throw new Error(data.error || 'Translation request failed');
  return data;
}

export interface AdConnectorStatus {
  ga4: { configured: boolean; measurementIdPresent: boolean };
  googleAds: { configured: boolean; note: string; campaigns: unknown[] };
  metaCapi: { configured: boolean; note: string; campaigns: unknown[] };
  emailProvider: {
    configured: boolean;
    provider: string;
    credentialsPresent?: boolean;
    senderConfigured?: boolean;
    stage?: EbookDeliveryStage;
  };
  secrets?: {
    sessionSecretConfigured: boolean;
    contentSealSecretConfigured: boolean;
    appUrlConfigured: boolean;
  };
  translationProvider: { configured: boolean; provider: string };
}

export async function fetchAdminIntegrationsStatus(): Promise<AdConnectorStatus> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/admin/integrations-status', { headers });
  const data = await safeReadJson<AdConnectorStatus & { error?: string }>(res, 'Unauthorized');
  if (!res.ok) throw new Error(data.error || 'Unauthorized');
  return data;
}

export async function sendAdminTestEmail(to: string): Promise<{
  status: string;
  deliveryStage?: EbookDeliveryStage;
  detail: string;
  provider: string;
}> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch('/api/admin/email-test', {
    method: 'POST',
    headers,
    body: JSON.stringify({ to }),
  });
  const data = await safeReadJson<{
    status: string;
    deliveryStage?: EbookDeliveryStage;
    detail: string;
    provider: string;
    error?: string;
  }>(res, 'Test email failed');
  if (!res.ok) throw new Error(data.error || 'Test email failed');
  return data;
}
