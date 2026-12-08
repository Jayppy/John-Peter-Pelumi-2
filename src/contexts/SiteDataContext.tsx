import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { testConnection } from '../config/firebase';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_EBOOK,
  DEFAULT_PAGES,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_SOCIAL_LINKS,
} from '../config/defaults';
import { checkAccessStatus } from '../services/apiClient';
import {
  getArticles,
  getEbookConfig,
  getProductCategories,
  getProducts,
  getProjects,
  getPublicSettings,
  getPublishedPages,
  getResources,
  getTestimonials,
} from '../services/firestoreService';
import type {
  Article,
  CreativeProject,
  EbookConfig,
  PageContent,
  Product,
  ProductCategory,
  ResourceItem,
  SiteSettings,
  SocialLinkItem,
  Testimonial,
} from '../types/platform';

interface SiteDataContextValue {
  loading: boolean;
  settings: SiteSettings;
  socialLinks: SocialLinkItem[];
  pages: Record<string, PageContent>;
  categories: ProductCategory[];
  products: Product[];
  testimonials: Testimonial[];
  projects: CreativeProject[];
  articles: Article[];
  resources: ResourceItem[];
  ebook: EbookConfig;
  contentAccess: { unlocked: boolean; expiresAtMs?: number; emailHint?: string };
  refreshPublicData: () => Promise<void>;
  refreshAccessStatus: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | undefined>(undefined);

export function SiteDataProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [pages, setPages] = useState<Record<string, PageContent>>(DEFAULT_PAGES);
  const [categories, setCategories] = useState<ProductCategory[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [projects, setProjects] = useState<CreativeProject[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [ebook, setEbook] = useState<EbookConfig>(DEFAULT_EBOOK);
  const [contentAccess, setContentAccess] = useState<{
    unlocked: boolean;
    expiresAtMs?: number;
    emailHint?: string;
  }>({ unlocked: false });

  const refreshAccessStatus = useCallback(async () => {
    try {
      const status = await checkAccessStatus();
      setContentAccess(status);
    } catch {
      setContentAccess({ unlocked: false });
    }
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoading(true);
    try {
      await testConnection();
      const [
        loadedSettings,
        loadedPages,
        loadedCategories,
        loadedProducts,
        loadedTestimonials,
        loadedProjects,
        loadedArticles,
        loadedResources,
        loadedEbook,
      ] = await Promise.all([
        getPublicSettings().catch(() => DEFAULT_PUBLIC_SETTINGS),
        getPublishedPages().catch(() => DEFAULT_PAGES),
        getProductCategories(false).catch(() => DEFAULT_CATEGORIES),
        getProducts(false).catch(() => []),
        getTestimonials(false).catch(() => []),
        getProjects(false).catch(() => []),
        getArticles(false).catch(() => []),
        getResources(false).catch(() => []),
        getEbookConfig().catch(() => DEFAULT_EBOOK),
      ]);
      setSettings(loadedSettings);
      setPages(loadedPages);
      setCategories(loadedCategories);
      setProducts(loadedProducts);
      setTestimonials(loadedTestimonials);
      setProjects(loadedProjects);
      setArticles(loadedArticles);
      setResources(loadedResources);
      setEbook(loadedEbook);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPublicData();
    refreshAccessStatus();
  }, [refreshPublicData, refreshAccessStatus]);

  let socialLinks: SocialLinkItem[] = DEFAULT_SOCIAL_LINKS;
  try {
    if (settings.socialLinksJson) {
      const parsed = JSON.parse(settings.socialLinksJson);
      if (Array.isArray(parsed)) {
        const isUneditedOriginalSeed =
          parsed.length === 3 &&
          parsed.every(
            (item: SocialLinkItem) =>
              ['whatsapp', 'linkedin', 'x'].includes(item.id) && !item.url
          );
        socialLinks = isUneditedOriginalSeed ? DEFAULT_SOCIAL_LINKS : parsed;
      }
    }
  } catch {
    socialLinks = DEFAULT_SOCIAL_LINKS;
  }

  return (
    <SiteDataContext.Provider
      value={{
        loading,
        settings,
        socialLinks,
        pages,
        categories,
        products,
        testimonials,
        projects,
        articles,
        resources,
        ebook,
        contentAccess,
        refreshPublicData,
        refreshAccessStatus,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
