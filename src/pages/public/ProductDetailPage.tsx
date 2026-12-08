import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { NotificationMessage } from '../../components/ui/FeedbackStates';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, settings } = useSiteData();
  const {
    selectedCurrency,
    setSelectedCurrency,
    currencies,
    fxData,
    formatProductPrice,
  } = useCurrency();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

  useEffect(() => {
    if (product) {
      trackEvent('product_view', `/products/${product.slug}`, product.id);
    }
  }, [product, trackEvent]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Product Not Found</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          This product may not be published yet, or may have been moved.
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[var(--accent-neolife)] text-white"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Catalogue</span>
        </Link>
      </div>
    );
  }

  const price = formatProductPrice(product.priceNgn);
  const shopUrl = sanitizeExternalUrl(product.shopUrl || settings.neolifeShopUrl);
  const gallery = product.images?.length ? product.images : [''];

  return (
    <>
      <SeoHead
        path={`/products/${product.slug}`}
        title={product.name}
        description={product.description?.slice(0, 155)}
        image={gallery[0]}
        type="product"
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Products</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
              <SafeImage
                src={gallery[selectedImageIdx]}
                alt={product.name}
                fallbackLabel={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    className={`aspect-[4/3] border overflow-hidden ${
                      i === selectedImageIdx
                        ? 'border-[var(--accent-neolife)]'
                        : 'border-[var(--border-hairline)]'
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`${product.name} view ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Product Discovery & Referral Module */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--accent-neolife)]">
                {product.categoryName} ·{' '}
                {product.availability === 'available'
                  ? 'Available'
                  : product.availability === 'out_of_stock'
                  ? 'Currently Out of Stock'
                  : 'Pending Store Link'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
                {product.name}
              </h1>
            </div>

            <div className="p-5 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-2xl font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {price.primaryDisplay}
                  </p>
                  {price.isConverted && (
                    <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                      {price.referenceDisplay} · Indicative conversion
                    </p>
                  )}
                </div>
                <select
                  aria-label="Select display currency"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono tabular-nums"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-mono">
                {fxData?.updatedAtIso
                  ? `Exchange rate date: ${new Date(fxData.updatedAtIso).toLocaleDateString()} (${
                      fxData.provider
                    })`
                  : 'NGN reference currency'}
              </p>
            </div>

            <p className="text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
              {product.description || 'Detailed product overview pending owner update.'}
            </p>

            {product.specifications && (
              <div className="border-t border-[var(--border-hairline)] pt-5 space-y-2">
                <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Product Information
                </h2>
                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line">
                  {product.specifications}
                </p>
              </div>
            )}

            <div className="pt-2 space-y-3">
              {shopUrl ? (
                <a
                  href={shopUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('shop_now_click', `/products/${product.slug}`, product.id)
                  }
                  className="inline-flex items-center gap-2 px-7 py-3 text-sm font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90"
                >
                  <span>{t('products.shopNow')}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <NotificationMessage
                  tone="info"
                  title="External Shopping Link Pending"
                  message="The approved NeoLife store URL for this item has not been added yet. No checkout is simulated on this site."
                  action={
                    <Link
                      to="/contact"
                      className="px-4 py-2 text-xs font-medium bg-[var(--accent-neolife)] text-white whitespace-nowrap"
                    >
                      Ask Owner
                    </Link>
                  }
                />
              )}
            </div>

            <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-4 leading-relaxed">
              {t('products.complianceNote')} Suitability varies by individual; always read official
              NeoLife packaging and consult a qualified professional before starting any new wellness
              regimen.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
