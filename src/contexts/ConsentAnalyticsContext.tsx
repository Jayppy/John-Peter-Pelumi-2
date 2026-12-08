import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { logAnalyticsEventFirestore } from '../services/firestoreService';
import { getStoredUtmParams } from '../services/urlUtils';
import { useSiteData } from './SiteDataContext';

export type ConsentLevel = 'unset' | 'essential' | 'analytics';

interface ConsentAnalyticsContextValue {
  consent: ConsentLevel;
  showBanner: boolean;
  openPreferences: () => void;
  acceptAnalytics: () => void;
  acceptEssentialOnly: () => void;
  trackEvent: (eventName: string, path: string, itemId?: string) => void;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const ConsentAnalyticsContext = createContext<ConsentAnalyticsContextValue | undefined>(undefined);

export function ConsentAnalyticsProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSiteData();
  const [consent, setConsent] = useState<ConsentLevel>(() => {
    if (typeof window === 'undefined') return 'unset';
    const saved = localStorage.getItem('jpp_cookie_consent');
    if (saved === 'analytics' || saved === 'essential') return saved;
    return 'unset';
  });
  const [bannerManuallyOpened, setBannerManuallyOpened] = useState(false);
  const recentEventsRef = useRef<Map<string, number>>(new Map());
  const externalTagsInitializedRef = useRef(false);

  useEffect(() => {
    if (consent !== 'analytics' || externalTagsInitializedRef.current) return;
    const gaId = settings.ga4MeasurementId?.trim();
    const adsId = settings.googleAdsId?.trim();
    const pixelId = settings.metaPixelId?.trim();

    if (gaId || adsId) {
      const primaryId = gaId || adsId;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function (...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag('js', new Date());
      if (gaId) window.gtag('config', gaId, { anonymize_ip: true });
      if (adsId) window.gtag('config', adsId);
    }

    if (pixelId) {
      const fbScript = document.createElement('script');
      fbScript.async = true;
      fbScript.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(fbScript);
      if (!window.fbq) {
        const fbqFn = function (...args: unknown[]) {
          (fbqFn as unknown as { queue: unknown[] }).queue.push(args);
        };
        (fbqFn as unknown as { queue: unknown[] }).queue = [];
        window.fbq = fbqFn;
      }
      window.fbq('init', pixelId);
      window.fbq('track', 'PageView');
    }

    externalTagsInitializedRef.current = true;
  }, [consent, settings.ga4MeasurementId, settings.googleAdsId, settings.metaPixelId]);

  const acceptAnalytics = () => {
    setConsent('analytics');
    setBannerManuallyOpened(false);
    try {
      localStorage.setItem('jpp_cookie_consent', 'analytics');
    } catch {
      // ignore
    }
  };

  const acceptEssentialOnly = () => {
    setConsent('essential');
    setBannerManuallyOpened(false);
    try {
      localStorage.setItem('jpp_cookie_consent', 'essential');
    } catch {
      // ignore
    }
  };

  const openPreferences = () => setBannerManuallyOpened(true);

  const trackEvent = useCallback(
    (eventName: string, path: string, itemId?: string) => {
      const dedupeKey = `${eventName}:${path}:${itemId || ''}`;
      const now = Date.now();
      const last = recentEventsRef.current.get(dedupeKey) || 0;
      if (now - last < 2000) return;
      recentEventsRef.current.set(dedupeKey, now);

      const utm = getStoredUtmParams();
      const referrer = typeof document !== 'undefined' ? document.referrer.slice(0, 300) : '';

      // First-party privacy-safe event (never includes PII)
      logAnalyticsEventFirestore({
        eventName,
        path,
        referrer,
        utmSource: utm.utmSource,
        utmMedium: utm.utmMedium,
        utmCampaign: utm.utmCampaign,
        itemId: itemId || '',
      });

      // External analytics only when visitor explicitly consented
      if (consent === 'analytics') {
        if (window.gtag) {
          window.gtag('event', eventName, {
            page_path: path,
            item_id: itemId || undefined,
          });
        }
        if (window.fbq) {
          window.fbq('trackCustom', eventName, {
            content_name: itemId || path,
          });
        }
      }
    },
    [consent]
  );

  return (
    <ConsentAnalyticsContext.Provider
      value={{
        consent,
        showBanner: consent === 'unset' || bannerManuallyOpened,
        openPreferences,
        acceptAnalytics,
        acceptEssentialOnly,
        trackEvent,
      }}
    >
      {children}
    </ConsentAnalyticsContext.Provider>
  );
}

export function useConsentAnalytics(): ConsentAnalyticsContextValue {
  const ctx = useContext(ConsentAnalyticsContext);
  if (!ctx) throw new Error('useConsentAnalytics must be used inside ConsentAnalyticsProvider');
  return ctx;
}
