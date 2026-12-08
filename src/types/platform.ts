export type AvailabilityStatus = 'available' | 'out_of_stock' | 'placeholder';
export type EnquiryStatus = 'new' | 'reviewed' | 'replied' | 'archived';
export type LeadSource = 'ebook' | 'resource_unlock' | 'newsletter';
export type DeliveryStatus = 'delivered' | 'pending_configuration' | 'failed' | 'not_applicable';

export interface SocialLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  isPlaceholder: boolean;
  visible: boolean;
}

export interface SiteSettings {
  scope: 'public' | 'private';
  siteTitle: string;
  brandTagline: string;
  portraitUrl: string;
  portraitAlt: string;
  contactEmail: string;
  whatsappNumber: string;
  whatsappMessage: string;
  neolifeShopUrl: string;
  neolifeRegisterUrl: string;
  studio74Url: string;
  referenceCurrency: string;
  unlockDurationDays: number;
  ga4MeasurementId: string;
  metaPixelId: string;
  googleAdsId: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  emailSenderName?: string;
  emailSenderAddress?: string;
  notificationEmail?: string;
  translationEnabled: boolean;
  socialLinksJson: string;
  updatedAt?: unknown;
}

export interface PageContent {
  id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  seoTitle?: string;
  seoDescription?: string;
  sections: Record<string, string>;
  published: boolean;
  updatedAt?: unknown;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  published: boolean;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  description: string;
  specifications?: string;
  priceNgn: number | null;
  referenceCurrency: string;
  images: string[];
  shopUrl: string;
  availability: AvailabilityStatus;
  featured: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  authorName: string;
  role?: string;
  context?: string;
  quote: string;
  category: 'product' | 'mentorship' | 'business' | 'creative';
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreativeProject {
  id: string;
  title: string;
  category: string;
  clientName?: string;
  description: string;
  thumbnailUrl: string;
  videoPreviewUrl?: string;
  externalUrl: string;
  displayOrder: number;
  featured: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  summary: string;
  coverImage?: string;
  sealedContent?: string;
  publicExcerpt?: string;
  category: string;
  author: string;
  publishedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  attachmentName?: string;
  sealedAttachmentUrl?: string;
  isGated: boolean;
  featured: boolean;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResourceItem {
  id: string;
  title: string;
  description: string;
  category: string;
  fileName?: string;
  fileSizeLabel?: string;
  sealedFileUrl?: string;
  isGated: boolean;
  downloadCount: number;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EbookConfig {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  coverImage: string;
  pdfFileName?: string;
  sealedPdfUrl?: string;
  pdfReady: boolean;
  topics: string[];
  published: boolean;
  updatedAt?: unknown;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  source: LeadSource;
  interestCategory?: string;
  campaign?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  newsletterConsent: boolean;
  consentTimestamp?: string;
  deliveryStatus?: DeliveryStatus;
  createdAt?: unknown;
}

export interface Enquiry {
  id: string;
  fullName: string;
  email: string;
  whatsapp?: string;
  category: string;
  message: string;
  sourcePage?: string;
  status: EnquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmailDelivery {
  id: string;
  recipientEmail: string;
  templateType: string;
  provider: string;
  status: 'sent' | 'unconfigured' | 'failed';
  detail?: string;
  createdAt?: unknown;
}

export interface AnalyticsEvent {
  id: string;
  eventName: string;
  path: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  itemId?: string;
  createdAt?: unknown;
}

export interface SupportedCurrency {
  code: string;
  name: string;
  symbol: string;
  enabled: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface ExchangeRateData {
  base: string;
  provider: string;
  rates: Record<string, number>;
  updatedAtIso: string;
  isFallback: boolean;
}

export interface TranslationResource {
  code: string;
  name: string;
  enabled: boolean;
  humanReviewed: boolean;
  strings: Record<string, string>;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetCollection: string;
  targetId?: string;
  createdAt?: unknown;
}
