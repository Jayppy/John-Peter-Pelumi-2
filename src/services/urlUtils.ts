export function sanitizeExternalUrl(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) &&
    !trimmed.startsWith('//') &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = number.replace(/[^\d]/g, '');
  if (!digits) return '';
  const text = encodeURIComponent(message || 'Hello John Peter Pelumi');
  return `https://wa.me/${digits}?text=${text}`;
}

export interface UtmParams {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

export function getStoredUtmParams(): UtmParams {
  if (typeof window === 'undefined') {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source') || sessionStorage.getItem('jpp_utm_source') || '';
    const utmMedium = urlParams.get('utm_medium') || sessionStorage.getItem('jpp_utm_medium') || '';
    const utmCampaign = urlParams.get('utm_campaign') || sessionStorage.getItem('jpp_utm_campaign') || '';
    if (utmSource) sessionStorage.setItem('jpp_utm_source', utmSource);
    if (utmMedium) sessionStorage.setItem('jpp_utm_medium', utmMedium);
    if (utmCampaign) sessionStorage.setItem('jpp_utm_campaign', utmCampaign);
    return {
      utmSource: utmSource.slice(0, 80),
      utmMedium: utmMedium.slice(0, 80),
      utmCampaign: utmCampaign.slice(0, 120),
    };
  } catch {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function createDocId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
