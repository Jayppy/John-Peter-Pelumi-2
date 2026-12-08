import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { CookieConsentBanner } from './CookieConsentBanner';
import { FloatingWhatsApp } from './FloatingWhatsApp';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { trackEvent } = useConsentAnalytics();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    trackEvent('page_view', location.pathname);
  }, [location.pathname, trackEvent]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CookieConsentBanner />
    </div>
  );
}
