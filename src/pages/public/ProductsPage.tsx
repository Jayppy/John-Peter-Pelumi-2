import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw, Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { Card } from '../../components/ui/Card';
import { EmptyState, NotificationMessage } from '../../components/ui/FeedbackStates';
import { ASSET_IMAGES } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';

export function ProductsPage() {
  const { categories, products, testimonials, settings } = useSiteData();
  const { isAdmin } = useAuth();
  const { t } = useLanguage();
  const {
    selectedCurrency,
    setSelectedCurrency,
    currencies,
    fxData,
    fxLoading,
    formatProductPrice,
  } = useCurrency();
  const { trackEvent } = useConsentAnalytics();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCatParam = searchParams.get('category') || 'all';
  const [activeCategory, setActiveCategory] = useState<string>(() => {
    if (initialCatParam === 'all') return 'all';
    const match = categories.find(
      (c) => c.id === initialCatParam || c.slug === initialCatParam
    );
    return match ? match.id : 'all';
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const param = searchParams.get('category');
    if (!param) return;
    const match = categories.find((c) => c.id === param || c.slug === param);
    if (match) setActiveCategory(match.id);
  }, [searchParams, categories]);

  const handleCategoryChange = (catId: string) => {
    setActiveCategory(catId);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      const cat = categories.find((c) => c.id === catId);
      searchParams.set('category', cat?.slug || catId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, searchQuery]);

  const productTestimonials = testimonials.filter((item) => item.category === 'product');

  return (
    <>
      <SeoHead
        path="/products"
        title="NeoLife Product Discovery"
        description="Explore NeoLife health & wellness, nutrition, home care, and skincare products through John Peter Pelumi's independent distributor platform."
      />

      {/* Botanical Green-Inspired Header */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--accent-neolife-soft)]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-neolife)] font-semibold">
                Independent NeoLife Product Catalogue
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
                {t('products.title')}
              </h1>
              <p className="text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                {t('products.subtitle')} Browse categories, search upcoming or published products,
                compare indicative international prices anchored to Nigerian Naira (NGN), and visit
                approved external store links.
              </p>
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 max-w-2xl text-xs text-[var(--text-muted)] space-y-1">
                <p className="font-medium text-[var(--text-primary)]">
                  Independent Distributor &amp; Product Disclaimer
                </p>
                <p>
                  {t('products.complianceNote')} Products shown are not intended for every
                  individual; please review official NeoLife labels and seek qualified professional
                  guidance where appropriate.
                </p>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden border border-[var(--border-hairline)]">
                <SafeImage
                  src={ASSET_IMAGES.neolifeShowcase}
                  alt="NeoLife wellness discovery"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Overview Strip (Always shows the 4 planned categories) */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(isSelected ? 'all' : cat.id)}
                  className={`text-left border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-neolife)] bg-[var(--accent-neolife-soft)]/60'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent-neolife)]'
                  }`}
                >
                  <p className="text-xs font-mono text-[var(--accent-neolife)]">Category</p>
                  <p className="font-display text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {cat.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter, Search & Frankfurter v2 Currency Toolbar */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            {/* Category Tabs */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Product Categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                onClick={() => handleCategoryChange('all')}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-[var(--accent-neolife)] text-white'
                    : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeCategory === cat.id
                      ? 'bg-[var(--accent-neolife)] text-white'
                      : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Search & Currency Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative min-w-[230px]">
                <Search
                  className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search NeoLife products"
                  className="w-full pl-8 pr-8 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="catalog-currency" className="text-[var(--text-secondary)] whitespace-nowrap">
                  Currency:
                </label>
                <select
                  id="catalog-currency"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="px-3 py-2 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-mono tabular-nums"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              {fxLoading && <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />}
              <span>
                Reference currency: NGN ·{' '}
                {fxData?.updatedAtIso
                  ? `Rates updated: ${new Date(fxData.updatedAtIso).toLocaleDateString()}`
                  : 'Rate update date unavailable'}
              </span>
            </span>
            {fxData?.provider && (
              <span>Source: {fxData.provider}</span>
            )}
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          {selectedCurrency !== 'NGN' && (
            <NotificationMessage
              tone={fxData?.isFallback ? 'warning' : 'info'}
              title={
                fxData?.isFallback
                  ? 'Live Exchange Rate Unavailable — NGN Reference Retained'
                  : 'Indicative Currency Conversion'
              }
              message={
                fxData?.isFallback
                  ? `Could not retrieve an indicative rate for ${selectedCurrency}. Original NGN prices remain shown without fabricated estimates.`
                  : `Converted ${selectedCurrency} amounts are indicative estimates anchored to NGN via ${
                      fxData?.provider || 'Frankfurter API v2'
                    } (${
                      fxData?.updatedAtIso
                        ? new Date(fxData.updatedAtIso).toLocaleDateString()
                        : 'date pending'
                    }). Final checkout prices are governed by the external NeoLife store.`
              }
            />
          )}

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProducts.map((product) => {
                const price = formatProductPrice(product.priceNgn);
                const shopUrl = sanitizeExternalUrl(product.shopUrl || settings.neolifeShopUrl);
                return (
                  <Card
                    key={product.id}
                    variant="neolife"
                    padding="none"
                    className="flex flex-col justify-between"
                  >
                    <div>
                      <Link
                        to={`/products/${product.slug}`}
                        className="block aspect-[4/3] bg-[var(--bg-surface)] overflow-hidden border-b border-[var(--border-hairline)]"
                      >
                        <SafeImage
                          src={product.images?.[0]}
                          alt={product.name}
                          fallbackLabel={product.name}
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </Link>
                      <div className="p-6 space-y-2.5">
                        <div className="text-xs text-[var(--text-muted)] flex items-center gap-2">
                          <span className="text-[var(--accent-neolife)] font-medium">
                            {product.categoryName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {product.availability === 'available'
                              ? 'Available'
                              : product.availability === 'out_of_stock'
                              ? 'Currently Out of Stock'
                              : 'Pending Store Link'}
                          </span>
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                          <Link to={`/products/${product.slug}`} className="hover:underline">
                            {product.name}
                          </Link>
                        </h2>
                        <p className="text-sm text-[var(--text-secondary)] line-clamp-3">
                          {product.description || 'Product description pending owner update.'}
                        </p>
                      </div>
                    </div>

                    <div className="p-6 pt-0 space-y-4">
                      <div className="pt-4 border-t border-[var(--border-hairline)]">
                        <p className="text-base font-mono font-medium tabular-nums text-[var(--text-primary)]">
                          {price.primaryDisplay}
                        </p>
                        {price.isConverted && (
                          <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                            {price.referenceDisplay} · Indicative only
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <Link
                          to={`/products/${product.slug}`}
                          className="flex-1 text-center px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] transition-colors whitespace-nowrap"
                        >
                          {t('products.viewDetails')}
                        </Link>
                        {shopUrl ? (
                          <a
                            href={shopUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackEvent('shop_now_click', '/products', product.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90 transition-opacity whitespace-nowrap"
                          >
                            <span>{t('products.shopNow')}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span
                            title="External NeoLife shopping URL pending owner configuration"
                            className="flex-1 text-center px-3 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] whitespace-nowrap"
                          >
                            Shop Link Pending
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title={
                products.length === 0
                  ? 'Product Catalogue Ready for Owner-Verified Entries'
                  : 'No Matching Products Found'
              }
              description={
                products.length === 0
                  ? 'No fictional NeoLife product names, prices, photos, or health claims are shown here. Genuine product entries, NGN prices, and approved NeoLife shop links appear automatically once published through the Admin Product Manager.'
                  : 'No published products matched your active category or search filter. Clear your filters to view all published items.'
              }
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  {(activeCategory !== 'all' || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        handleCategoryChange('all');
                        setSearchQuery('');
                      }}
                      className="px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
                    >
                      Reset Filters
                    </button>
                  )}
                  <Link
                    to="/contact"
                    className="px-5 py-2.5 text-xs font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90"
                  >
                    Ask About NeoLife Products
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin/products"
                      className="px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                    >
                      Manage Products in Admin
                    </Link>
                  )}
                </div>
              }
            />
          )}
        </div>
      </section>

      {/* Testimonials — Strictly empty until genuine authorized submissions are added */}
      <section>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-[var(--accent-neolife)] font-medium">
              Verified Feedback
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Customer Stories &amp; Testimonials
            </h2>
          </div>

          {productTestimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {productTestimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4"
                >
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    “{item.quote}”
                  </p>
                  <footer className="text-xs text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--text-primary)]">{item.authorName}</span>
                    {item.role && <span> · {item.role}</span>}
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              No customer testimonials have been published yet. Only genuine, authorized customer
              feedback added through the Admin Testimonial Manager appears here.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
