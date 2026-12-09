import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../config/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_CURRENCIES,
  DEFAULT_EBOOK,
  DEFAULT_PAGES,
  DEFAULT_PUBLIC_SETTINGS,
} from '../config/defaults';
import type {
  AnalyticsEvent,
  Article,
  AuditLog,
  CreativeProject,
  EbookConfig,
  EmailDelivery,
  Enquiry,
  EnquiryStatus,
  Lead,
  PageContent,
  Product,
  ProductCategory,
  ResourceItem,
  SiteSettings,
  SupportedCurrency,
  Testimonial,
  TranslationResource,
} from '../types/platform';
import { createDocId } from './urlUtils';

const PRIMARY_ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL || 'johnpelumi50@gmail.com'
)
  .trim()
  .toLowerCase();

export async function ensureAdminRecord(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return false;
  if (user.email.trim().toLowerCase() !== PRIMARY_ADMIN_EMAIL) return false;
  const adminRef = doc(db, 'admins', user.uid);
  try {
    const snap = await getDoc(adminRef);
    if (snap.exists()) return true;
    await setDoc(adminRef, {
      uid: user.uid,
      email: user.email.slice(0, 200),
      displayName: (user.displayName || 'John Peter Pelumi').slice(0, 120),
      role: 'admin',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Admin verification check failed:', err);
    const code = (err as { code?: string } | null)?.code || '';
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Admin verification failed in Firestore (${code || 'error'}): ${detail}`
    );
  }
}

export async function recordAuditLog(action: string, targetCollection: string, targetId?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = createDocId('audit');
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: user.uid,
      actorEmail: (user.email || '').slice(0, 200),
      action: action.slice(0, 120),
      targetCollection: targetCollection.slice(0, 80),
      targetId: targetId ? targetId.slice(0, 128) : '',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `auditLogs/${id}`);
  }
}

export async function getPublicSettings(): Promise<SiteSettings> {
  const path = 'siteSettings/public';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (!snap.exists()) return DEFAULT_PUBLIC_SETTINGS;
    return { ...DEFAULT_PUBLIC_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getPrivateSettings(): Promise<Partial<SiteSettings>> {
  const path = 'siteSettings/private';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'private'));
    return snap.exists() ? (snap.data() as Partial<SiteSettings>) : {};
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveSiteSettings(scope: 'public' | 'private', data: Partial<SiteSettings>): Promise<void> {
  const path = `siteSettings/${scope}`;
  try {
    const cleaned = { ...data, scope, updatedAt: serverTimestamp() };
    await setDoc(doc(db, 'siteSettings', scope), cleaned, { merge: true });
    await recordAuditLog(`Updated ${scope} settings`, 'siteSettings', scope);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getPublishedPages(): Promise<Record<string, PageContent>> {
  const path = 'pages';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(30));
    const snap = await getDocs(q);
    const merged: Record<string, PageContent> = { ...DEFAULT_PAGES };
    snap.forEach((docSnap) => {
      const data = docSnap.data() as PageContent;
      merged[docSnap.id] = { ...data, id: docSnap.id };
    });
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getAllPagesAdmin(): Promise<PageContent[]> {
  const path = 'pages';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    const map: Record<string, PageContent> = { ...DEFAULT_PAGES };
    snap.forEach((d) => {
      map[d.id] = { ...(d.data() as PageContent), id: d.id };
    });
    return Object.values(map);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function savePageContent(pageId: string, payload: Omit<PageContent, 'updatedAt'>): Promise<void> {
  const path = `pages/${pageId}`;
  try {
    await setDoc(doc(db, 'pages', pageId), {
      slug: payload.slug.slice(0, 80),
      title: payload.title.slice(0, 160),
      subtitle: (payload.subtitle || '').slice(0, 400),
      seoTitle: (payload.seoTitle || '').slice(0, 120),
      seoDescription: (payload.seoDescription || '').slice(0, 320),
      sections: payload.sections || {},
      published: Boolean(payload.published),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog('Saved page content', 'pages', pageId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getProductCategories(includeUnpublished = false): Promise<ProductCategory[]> {
  const path = 'productCategories';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty && !includeUnpublished) return DEFAULT_CATEGORIES;
    const list: ProductCategory[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as ProductCategory), id: d.id }));
    return list.length ? list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)) : DEFAULT_CATEGORIES;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProductCategory(cat: Omit<ProductCategory, 'updatedAt'>): Promise<void> {
  const path = `productCategories/${cat.id}`;
  try {
    await setDoc(doc(db, 'productCategories', cat.id), {
      name: cat.name.slice(0, 80),
      slug: cat.slug.slice(0, 80),
      description: (cat.description || '').slice(0, 400),
      sortOrder: Number(cat.sortOrder || 0),
      published: Boolean(cat.published),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog('Saved category', 'productCategories', cat.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getProducts(includeUnpublished = false): Promise<Product[]> {
  const path = 'products';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    const list: Product[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Product), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProduct(product: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const base = {
      name: product.name.slice(0, 140),
      slug: product.slug.slice(0, 140),
      categoryId: product.categoryId.slice(0, 80),
      categoryName: product.categoryName.slice(0, 80),
      description: (product.description || '').slice(0, 3000),
      specifications: (product.specifications || '').slice(0, 2000),
      priceNgn: product.priceNgn === null ? null : Math.max(0, Number(product.priceNgn)),
      referenceCurrency: (product.referenceCurrency || 'NGN').slice(0, 10),
      images: (product.images || []).slice(0, 8),
      shopUrl: (product.shopUrl || '').slice(0, 500),
      availability: product.availability,
      featured: Boolean(product.featured),
      published: Boolean(product.published),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'products', product.id), base);
    }
    await recordAuditLog(isNew ? 'Created product' : 'Updated product', 'products', product.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDocumentById(collectionName: string, id: string): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
    await recordAuditLog(`Deleted ${collectionName} record`, collectionName, id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function getTestimonials(includeUnpublished = false): Promise<Testimonial[]> {
  const path = 'testimonials';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    const list: Testimonial[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Testimonial), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveTestimonial(item: Omit<Testimonial, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `testimonials/${item.id}`;
  try {
    const base = {
      authorName: item.authorName.slice(0, 100),
      role: (item.role || '').slice(0, 120),
      context: (item.context || '').slice(0, 120),
      quote: item.quote.slice(0, 1200),
      category: item.category,
      published: Boolean(item.published),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'testimonials', item.id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'testimonials', item.id), base);
    }
    await recordAuditLog(isNew ? 'Created testimonial' : 'Updated testimonial', 'testimonials', item.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getProjects(includeUnpublished = false): Promise<CreativeProject[]> {
  const path = 'projects';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    const list: CreativeProject[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as CreativeProject), id: d.id }));
    return list.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProject(item: Omit<CreativeProject, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `projects/${item.id}`;
  try {
    const base = {
      title: item.title.trim().slice(0, 140),
      category: item.category.trim().slice(0, 80),
      clientName: (item.clientName || '').trim().slice(0, 120),
      description: (item.description || '').trim().slice(0, 1200),
      thumbnailUrl: (item.thumbnailUrl || '').trim().slice(0, 500),
      videoPreviewUrl: (item.videoPreviewUrl || '').trim().slice(0, 500),
      externalUrl: (item.externalUrl || '').trim().slice(0, 500),
      displayOrder: Math.max(1, Number(item.displayOrder || 1)),
      featured: Boolean(item.featured),
      published: Boolean(item.published),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'projects', item.id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'projects', item.id), base);
    }
    await recordAuditLog(isNew ? 'Created project' : 'Updated project', 'projects', item.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getArticles(includeUnpublished = false): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    const list: Article[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Article), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveArticle(item: Omit<Article, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `articles/${item.id}`;
  try {
    const base = {
      title: item.title.slice(0, 180),
      slug: item.slug.slice(0, 160),
      summary: item.summary.slice(0, 600),
      coverImage: (item.coverImage || '').slice(0, 500),
      sealedContent: (item.sealedContent || '').slice(0, 60000),
      publicExcerpt: (item.publicExcerpt || '').slice(0, 1200),
      category: item.category.slice(0, 80),
      author: (item.author || 'John Peter Pelumi').slice(0, 100),
      publishedAt: (item.publishedAt || new Date().toISOString().slice(0, 10)).slice(0, 60),
      seoTitle: (item.seoTitle || '').slice(0, 120),
      seoDescription: (item.seoDescription || '').slice(0, 320),
      attachmentName: (item.attachmentName || '').slice(0, 160),
      sealedAttachmentUrl: (item.sealedAttachmentUrl || '').slice(0, 2000),
      isGated: Boolean(item.isGated),
      featured: Boolean(item.featured),
      published: Boolean(item.published),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'articles', item.id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'articles', item.id), base);
    }
    await recordAuditLog(isNew ? 'Created article' : 'Updated article', 'articles', item.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getResources(includeUnpublished = false): Promise<ResourceItem[]> {
  const path = 'resources';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    const list: ResourceItem[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as ResourceItem), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveResource(item: Omit<ResourceItem, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `resources/${item.id}`;
  try {
    const base = {
      title: item.title.slice(0, 160),
      description: (item.description || '').slice(0, 1500),
      category: item.category.slice(0, 80),
      fileName: (item.fileName || '').slice(0, 200),
      fileSizeLabel: (item.fileSizeLabel || '').slice(0, 40),
      sealedFileUrl: (item.sealedFileUrl || '').slice(0, 2000),
      isGated: Boolean(item.isGated),
      downloadCount: Number(item.downloadCount || 0),
      published: Boolean(item.published),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'resources', item.id), { ...base, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, 'resources', item.id), base);
    }
    await recordAuditLog(isNew ? 'Created resource' : 'Updated resource', 'resources', item.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getEbookConfig(includeUnpublished = false): Promise<EbookConfig> {
  const path = includeUnpublished ? 'ebooks/student-digital-startup-pack' : 'ebooks';
  const normalizeTitle = (title?: string) =>
    title === 'Student Digital Startup Pack' ? 'Student Digital Starter Pack' : title;

  try {
    if (includeUnpublished) {
      const snap = await getDoc(doc(db, 'ebooks', 'student-digital-startup-pack'));
      if (!snap.exists()) return DEFAULT_EBOOK;
      const data = snap.data() as Partial<EbookConfig>;
      return {
        ...DEFAULT_EBOOK,
        ...data,
        title: normalizeTitle(data.title) || DEFAULT_EBOOK.title,
        id: snap.id,
      };
    }
    const q = query(collection(db, 'ebooks'), where('published', '==', true), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_EBOOK;
    const first = snap.docs[0];
    const data = first.data() as Partial<EbookConfig>;
    return {
      ...DEFAULT_EBOOK,
      ...data,
      title: normalizeTitle(data.title) || DEFAULT_EBOOK.title,
      id: first.id,
    };
  } catch (err) {
    handleFirestoreError(err, includeUnpublished ? OperationType.GET : OperationType.LIST, path);
  }
}

export async function saveEbookConfig(ebook: Omit<EbookConfig, 'updatedAt'>): Promise<void> {
  const id = 'student-digital-startup-pack';
  const path = `ebooks/${id}`;
  try {
    await setDoc(doc(db, 'ebooks', id), {
      title: ebook.title.slice(0, 160),
      subtitle: (ebook.subtitle || '').slice(0, 400),
      description: (ebook.description || '').slice(0, 2000),
      coverImage: (ebook.coverImage || '').slice(0, 500),
      pdfFileName: (ebook.pdfFileName || '').slice(0, 200),
      sealedPdfUrl: (ebook.sealedPdfUrl || '').slice(0, 2000),
      pdfReady: Boolean(ebook.pdfReady),
      topics: (ebook.topics || []).slice(0, 20),
      published: Boolean(ebook.published),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog('Updated eBook configuration', 'ebooks', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function submitPublicLead(lead: Omit<Lead, 'id' | 'createdAt'>): Promise<string> {
  const id = createDocId('lead');
  const path = `leads/${id}`;
  try {
    await setDoc(doc(db, 'leads', id), {
      name: lead.name.trim().slice(0, 120),
      email: lead.email.trim().toLowerCase().slice(0, 200),
      source: lead.source === 'ebook' ? 'resource_unlock' : lead.source,
      interestCategory: (lead.interestCategory || '').slice(0, 80),
      campaign: (lead.campaign || '').slice(0, 120),
      utmSource: (lead.utmSource || '').slice(0, 80),
      utmMedium: (lead.utmMedium || '').slice(0, 80),
      utmCampaign: (lead.utmCampaign || '').slice(0, 120),
      newsletterConsent: Boolean(lead.newsletterConsent),
      consentTimestamp: lead.newsletterConsent ? lead.consentTimestamp || new Date().toISOString() : '',
      deliveryStatus: 'not_applicable',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitPublicEnquiry(enquiry: Omit<Enquiry, 'id' | 'status' | 'createdAt'>): Promise<string> {
  const id = createDocId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      fullName: enquiry.fullName.trim().slice(0, 120),
      email: enquiry.email.trim().toLowerCase().slice(0, 200),
      whatsapp: (enquiry.whatsapp || '').trim().slice(0, 40),
      category: enquiry.category.slice(0, 80),
      message: enquiry.message.trim().slice(0, 3000),
      sourcePage: (enquiry.sourcePage || '').slice(0, 120),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function getLeadsAdmin(): Promise<Lead[]> {
  const path = 'leads';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(200)));
    const list: Lead[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Lead), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getEnquiriesAdmin(): Promise<Enquiry[]> {
  const path = 'enquiries';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(200)));
    const list: Enquiry[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as Enquiry), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus, existingData: Enquiry): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      fullName: existingData.fullName,
      email: existingData.email,
      category: existingData.category,
      message: existingData.message,
      status,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(`Updated enquiry status to ${status}`, 'enquiries', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function logAnalyticsEventFirestore(event: Omit<AnalyticsEvent, 'id' | 'createdAt'>): Promise<void> {
  const id = createDocId('evt');
  const path = `analyticsEvents/${id}`;
  try {
    await setDoc(doc(db, 'analyticsEvents', id), {
      eventName: event.eventName.slice(0, 80),
      path: event.path.slice(0, 200),
      referrer: (event.referrer || '').slice(0, 300),
      utmSource: (event.utmSource || '').slice(0, 80),
      utmMedium: (event.utmMedium || '').slice(0, 80),
      utmCampaign: (event.utmCampaign || '').slice(0, 120),
      itemId: (event.itemId || '').slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking telemetry failure must never break UX
  }
}

export async function getAnalyticsEventsAdmin(): Promise<AnalyticsEvent[]> {
  const path = 'analyticsEvents';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(500)));
    const list: AnalyticsEvent[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as AnalyticsEvent), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getEmailDeliveriesAdmin(): Promise<EmailDelivery[]> {
  const path = 'emailDeliveries';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)));
    const list: EmailDelivery[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as EmailDelivery), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getSupportedCurrencies(includeDisabled = false): Promise<SupportedCurrency[]> {
  const path = 'supportedCurrencies';
  try {
    const q = includeDisabled
      ? query(collection(db, path), limit(30))
      : query(collection(db, path), where('enabled', '==', true), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_CURRENCIES;
    const list: SupportedCurrency[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as SupportedCurrency), code: d.id }));
    return list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCurrency(currency: Omit<SupportedCurrency, 'updatedAt'>): Promise<void> {
  const code = currency.code.toUpperCase().slice(0, 6);
  const path = `supportedCurrencies/${code}`;
  try {
    await setDoc(doc(db, 'supportedCurrencies', code), {
      code,
      name: currency.name.slice(0, 60),
      symbol: currency.symbol.slice(0, 8),
      enabled: Boolean(currency.enabled),
      sortOrder: Number(currency.sortOrder || 0),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog('Updated currency', 'supportedCurrencies', code);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getTranslationResources(includeDisabled = false): Promise<TranslationResource[]> {
  const path = 'translationResources';
  try {
    const q = includeDisabled
      ? query(collection(db, path), limit(30))
      : query(collection(db, path), where('enabled', '==', true), limit(30));
    const snap = await getDocs(q);
    const list: TranslationResource[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as TranslationResource), code: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveTranslationResource(item: Omit<TranslationResource, 'updatedAt'>): Promise<void> {
  const code = item.code.toLowerCase().slice(0, 12);
  const path = `translationResources/${code}`;
  try {
    await setDoc(doc(db, 'translationResources', code), {
      code,
      name: item.name.slice(0, 60),
      enabled: Boolean(item.enabled),
      humanReviewed: Boolean(item.humanReviewed),
      strings: item.strings || {},
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog('Updated language dictionary', 'translationResources', code);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getAuditLogsAdmin(): Promise<AuditLog[]> {
  const path = 'auditLogs';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)));
    const list: AuditLog[] = [];
    snap.forEach((d) => list.push({ ...(d.data() as AuditLog), id: d.id }));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const MAX_PUBLIC_MEDIA_BYTES = 10 * 1024 * 1024 - 1; // Matches Firebase Storage < 10 MB rule
const MAX_GATED_ASSET_BYTES = 25 * 1024 * 1024 - 1; // Matches Firebase Storage < 25 MB rule

export function validatePublicImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Please upload a valid image file (JPEG, PNG, WebP, or GIF).';
  }
  if (file.size > MAX_PUBLIC_MEDIA_BYTES) {
    return 'Image file must be smaller than 10 MB.';
  }
  return null;
}

export function validatePublicVideoFile(file: File): string | null {
  if (!ALLOWED_VIDEO_MIME_TYPES.has(file.type)) {
    return 'Please upload a valid video preview file (MP4, WebM, or MOV).';
  }
  if (file.size > MAX_PUBLIC_MEDIA_BYTES) {
    return 'Video preview file must be smaller than 10 MB (or paste an external HTTPS MP4 URL).';
  }
  return null;
}

const ALLOWED_GATED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/zip',
  'application/octet-stream',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export function validateGatedFile(file: File): string | null {
  const isAllowedDoc =
    ALLOWED_GATED_MIME_TYPES.has(file.type) ||
    file.type.startsWith('application/vnd.openxmlformats-officedocument.') ||
    ALLOWED_IMAGE_MIME_TYPES.has(file.type);
  if (!isAllowedDoc) {
    return 'Please upload a valid PDF, Office document, ZIP archive, or raster image (JPEG, PNG, WebP, GIF).';
  }
  if (file.size > MAX_GATED_ASSET_BYTES) {
    return 'Gated file must be smaller than 25 MB.';
  }
  return null;
}

export async function uploadStorageFile(
  folder: 'public' | 'gated',
  subFolder: string,
  file: File
): Promise<string> {
  if (folder === 'public') {
    const isVideoFolder = subFolder.includes('video');
    const errMsg = isVideoFolder ? validatePublicVideoFile(file) : validatePublicImageFile(file);
    if (errMsg) {
      throw new Error(errMsg);
    }
  } else {
    const errMsg = validateGatedFile(file);
    if (errMsg) {
      throw new Error(errMsg);
    }
  }

  const safeFolder = subFolder.replace(/[^a-zA-Z0-9/_-]/g, '').replace(/^\/+|\/+$/g, '');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${folder}/${safeFolder}/${Date.now()}_${safeName}`;
  const fileRef = ref(storage, objectPath);
  await uploadBytes(fileRef, file, { contentType: file.type || 'application/octet-stream' });

  // Gated assets never mint public Firebase download tokens; backend streams authorized downloads.
  if (folder === 'gated') {
    return objectPath;
  }
  return getDownloadURL(fileRef);
}

export async function deleteStorageObject(objectPath: string): Promise<void> {
  const trimmed = objectPath.trim();
  if (!trimmed || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return;
  }
  await deleteObject(ref(storage, trimmed));
}

export async function seedInitialFoundationAdmin(): Promise<void> {
  await saveSiteSettings('public', DEFAULT_PUBLIC_SETTINGS);
  for (const cat of DEFAULT_CATEGORIES) {
    await saveProductCategory(cat);
  }
  for (const cur of DEFAULT_CURRENCIES) {
    await saveCurrency(cur);
  }
  await saveEbookConfig(DEFAULT_EBOOK);
  for (const [slug, page] of Object.entries(DEFAULT_PAGES)) {
    await savePageContent(slug, page);
  }
}
