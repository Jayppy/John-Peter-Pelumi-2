import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { AuthProvider } from './contexts/AuthContext';
import { ConsentAnalyticsProvider } from './contexts/ConsentAnalyticsContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { SiteDataProvider } from './contexts/SiteDataContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AboutPage } from './pages/public/AboutPage';
import { ArticleDetailPage } from './pages/public/ArticleDetailPage';
import { BusinessOpportunityPage } from './pages/public/BusinessOpportunityPage';
import { ContactPage } from './pages/public/ContactPage';
import { CreativeWorkPage } from './pages/public/CreativeWorkPage';
import { EbookLandingPage } from './pages/public/EbookLandingPage';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { InsightsPage } from './pages/public/InsightsPage';
import { LegalPage } from './pages/public/LegalPage';
import { MyJourneyPage } from './pages/public/MyJourneyPage';
import { OrganizationPage } from './pages/public/OrganizationPage';
import { ProductDetailPage } from './pages/public/ProductDetailPage';
import { ProductsPage } from './pages/public/ProductsPage';
import { ResourcesPage } from './pages/public/ResourcesPage';
import { WhatIDoPage } from './pages/public/WhatIDoPage';

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminPagesManager = lazy(() =>
  import('./pages/admin/AdminPagesManager').then((m) => ({ default: m.AdminPagesManager }))
);
const AdminProductsManager = lazy(() =>
  import('./pages/admin/AdminProductsManager').then((m) => ({ default: m.AdminProductsManager }))
);
const AdminTestimonialsManager = lazy(() =>
  import('./pages/admin/AdminTestimonialsManager').then((m) => ({
    default: m.AdminTestimonialsManager,
  }))
);
const AdminProjectsManager = lazy(() =>
  import('./pages/admin/AdminProjectsManager').then((m) => ({ default: m.AdminProjectsManager }))
);
const AdminArticlesManager = lazy(() =>
  import('./pages/admin/AdminArticlesManager').then((m) => ({ default: m.AdminArticlesManager }))
);
const AdminResourcesManager = lazy(() =>
  import('./pages/admin/AdminResourcesManager').then((m) => ({ default: m.AdminResourcesManager }))
);
const AdminEbooksManager = lazy(() =>
  import('./pages/admin/AdminEbooksManager').then((m) => ({ default: m.AdminEbooksManager }))
);
const AdminLeadsManager = lazy(() =>
  import('./pages/admin/AdminLeadsManager').then((m) => ({ default: m.AdminLeadsManager }))
);
const AdminEnquiriesManager = lazy(() =>
  import('./pages/admin/AdminEnquiriesManager').then((m) => ({ default: m.AdminEnquiriesManager }))
);
const AdminAnalyticsManager = lazy(() =>
  import('./pages/admin/AdminAnalyticsManager').then((m) => ({ default: m.AdminAnalyticsManager }))
);
const AdminLanguagesManager = lazy(() =>
  import('./pages/admin/AdminLanguagesManager').then((m) => ({ default: m.AdminLanguagesManager }))
);
const AdminCurrenciesManager = lazy(() =>
  import('./pages/admin/AdminCurrenciesManager').then((m) => ({ default: m.AdminCurrenciesManager }))
);
const AdminSettingsManager = lazy(() =>
  import('./pages/admin/AdminSettingsManager').then((m) => ({ default: m.AdminSettingsManager }))
);

function PublicRouteShell() {
  return (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  );
}

function NotFoundPage() {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent-royal)] font-semibold">404</p>
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-[var(--text-primary)]">
        Page Not Found
      </h1>
      <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-lg mx-auto">
        The page you requested could not be located. Return to the main site to explore digital
        skills, NeoLife products, 74 Studio projects, and educational resources.
      </p>
      <div className="pt-2">
        <Link
          to="/"
          className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </section>
  );
}

function AdminLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-sm">
      Loading console module...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <SiteDataProvider>
              <LanguageProvider>
                <CurrencyProvider>
                  <ConsentAnalyticsProvider>
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <Routes>
                        {/* Public Website Routes */}
                        <Route element={<PublicRouteShell />}>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/about" element={<AboutPage />} />
                          <Route path="/how-it-works" element={<HowItWorksPage />} />
                          <Route path="/organization" element={<OrganizationPage />} />
                          <Route path="/my-journey" element={<MyJourneyPage />} />
                          <Route path="/what-i-do" element={<WhatIDoPage />} />
                          <Route path="/products" element={<ProductsPage />} />
                          <Route path="/products/:slug" element={<ProductDetailPage />} />
                          <Route path="/business-opportunity" element={<BusinessOpportunityPage />} />
                          <Route path="/creative-work" element={<CreativeWorkPage />} />
                          <Route path="/portfolio" element={<Navigate to="/creative-work" replace />} />
                          <Route path="/books" element={<Navigate to="/resources" replace />} />
                          <Route path="/resources/ebook" element={<EbookLandingPage />} />
                          <Route path="/resources" element={<ResourcesPage />} />
                          <Route path="/insights" element={<InsightsPage />} />
                          <Route path="/insights/:slug" element={<ArticleDetailPage />} />
                          <Route path="/blog" element={<InsightsPage />} />
                          <Route path="/blog/:slug" element={<ArticleDetailPage />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="/privacy-policy" element={<LegalPage slug="privacy-policy" />} />
                          <Route path="/terms" element={<LegalPage slug="terms" />} />
                          <Route path="/cookie-policy" element={<LegalPage slug="cookie-policy" />} />
                        </Route>

                        {/* Private Administration Console Routes */}
                        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                        <Route path="/admin/login" element={<AdminLoginPage />} />
                        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                        <Route path="/admin/pages" element={<AdminPagesManager />} />
                        <Route path="/admin/products" element={<AdminProductsManager />} />
                        <Route path="/admin/testimonials" element={<AdminTestimonialsManager />} />
                        <Route path="/admin/projects" element={<AdminProjectsManager />} />
                        <Route path="/admin/articles" element={<AdminArticlesManager />} />
                        <Route path="/admin/content" element={<AdminArticlesManager />} />
                        <Route path="/admin/resources" element={<AdminResourcesManager />} />
                        <Route path="/admin/ebooks" element={<AdminEbooksManager />} />
                        <Route path="/admin/leads" element={<AdminLeadsManager />} />
                        <Route path="/admin/enquiries" element={<AdminEnquiriesManager />} />
                        <Route path="/admin/analytics" element={<AdminAnalyticsManager />} />
                        <Route path="/admin/languages" element={<AdminLanguagesManager />} />
                        <Route path="/admin/currencies" element={<AdminCurrenciesManager />} />
                        <Route path="/admin/settings" element={<AdminSettingsManager />} />

                        {/* Fallback */}
                        <Route
                          path="*"
                          element={
                            <PublicLayout>
                              <NotFoundPage />
                            </PublicLayout>
                          }
                        />
                      </Routes>
                    </Suspense>
                  </ConsentAnalyticsProvider>
                </CurrencyProvider>
              </LanguageProvider>
            </SiteDataProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
