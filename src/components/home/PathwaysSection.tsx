import { ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';
import { RevealSection } from '../RevealSection';
import { Card } from '../ui/Card';
import { SectionHeading } from '../ui/SectionHeading';

export function PathwaysSection() {
  const { settings } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();
  const studioUrl = sanitizeExternalUrl(settings.studio74Url || 'https://74-studio.com');

  return (
    <RevealSection>
      <section id="what-i-do" className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <SectionHeading
            kicker="02. What I Do"
            title={t('whatIDo.title')}
            subtitle="Two distinct yet complementary pathways: freelancing & digital skills education alongside product-centered business development with NeoLife. Neither guarantees automatic income or employment."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card padding="lg" interactive className="flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="text-xs font-mono text-[var(--accent-gold)]">Pathway A</span>
                <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  {t('whatIDo.pathwayA.title')}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Helping people learn valuable digital skills, develop practical abilities, understand
                  freelancing clearly, and explore opportunities to serve clients responsibly—backed by
                  real creative production work at 74 Studio.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[var(--border-hairline)]">
                <Link
                  to="/what-i-do"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors"
                >
                  <span>Explore Digital Skills</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href={studioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('studio74_click', '/', 'pathway-a')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-gold)] hover:underline underline-offset-4"
                >
                  <span>Visit 74 Studio</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </Card>

            <Card
              variant="neolife"
              padding="lg"
              interactive
              className="flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <span className="text-xs font-mono text-[var(--accent-neolife)]">Pathway B</span>
                <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  {t('whatIDo.pathwayB.title')}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Introducing visitors to the NeoLife business opportunity—where people learn the
                  product-driven business model, customer development, relationship-building, and
                  leadership through consistent effort rather than automated promises.
                </p>
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <Link
                  to="/business-opportunity"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-neolife)] hover:opacity-80 transition-opacity"
                >
                  <span>{t('whatIDo.learnOpportunity')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </RevealSection>
  );
}
