import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ASSET_IMAGES } from '../../config/defaults';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';
import { RevealSection } from '../RevealSection';
import { SafeImage } from '../SafeImage';
import { ActionLink } from '../ui/Button';
import { Card } from '../ui/Card';
import { SectionHeading } from '../ui/SectionHeading';

export function NeoLifePreviewSection() {
  const { settings, categories, products } = useSiteData();
  const { t } = useLanguage();
  const { formatProductPrice } = useCurrency();
  const { trackEvent } = useConsentAnalytics();

  const featuredProducts = (products.filter((p) => p.featured).length
    ? products.filter((p) => p.featured)
    : products
  ).slice(0, 3);

  return (
    <RevealSection>
      <section
        id="neolife-preview"
        className="border-b border-[var(--border-hairline)] bg-[var(--accent-neolife-soft)]/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <SectionHeading
                kicker="05. NeoLife Product Discovery"
                accent="neolife"
                title={t('products.title')}
                subtitle={`${t('products.subtitle')} ${t('products.complianceNote')}`}
              />
              <div>
                <ActionLink to="/products" variant="neolife" size="md">
                  <span>Explore NeoLife Products</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </ActionLink>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden border border-[var(--border-hairline)]">
                <SafeImage
                  src={ASSET_IMAGES.neolifeShowcase}
                  alt="Botanical wellness showcase"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Four Planned Category Placeholders: Health, Nutrition, Home Care, Skincare */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.slice(0, 4).map((cat) => (
              <Link key={cat.id} to={`/products?category=${encodeURIComponent(cat.slug)}`}>
                <Card
                  variant="neolife"
                  padding="md"
                  interactive
                  className="h-full space-y-2 hover:bg-[var(--bg-surface)]"
                >
                  <p className="text-xs font-mono text-[var(--accent-neolife)]">Category</p>
                  <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {cat.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>

          {featuredProducts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredProducts.map((product) => {
                const price = formatProductPrice(product.priceNgn);
                const shopLink = sanitizeExternalUrl(product.shopUrl || settings.neolifeShopUrl);
                return (
                  <Card
                    key={product.id}
                    variant="neolife"
                    padding="none"
                    className="flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-[var(--bg-surface)] overflow-hidden border-b border-[var(--border-hairline)]">
                        <SafeImage
                          src={product.images?.[0]}
                          alt={product.name}
                          fallbackLabel={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <p className="text-xs text-[var(--accent-neolife)] font-medium">
                          {product.categoryName}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          {product.description}
                        </p>
                      </div>
                    </div>
                    <div className="p-5 pt-0 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-mono font-medium tabular-nums text-[var(--text-primary)]">
                          {price.primaryDisplay}
                        </p>
                        {price.isConverted && (
                          <p className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                            {price.referenceDisplay}
                          </p>
                        )}
                      </div>
                      {shopLink ? (
                        <a
                          href={shopLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent('shop_now_click', '/', product.id)}
                          className="px-4 py-2 text-xs font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90 whitespace-nowrap"
                        >
                          {t('products.shopNow')}
                        </a>
                      ) : (
                        <Link
                          to={`/products/${product.slug}`}
                          className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] whitespace-nowrap"
                        >
                          {t('products.viewDetails')}
                        </Link>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </RevealSection>
  );
}
