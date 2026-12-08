import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../../config/defaults';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { RevealSection } from '../RevealSection';
import { SafeImage } from '../SafeImage';
import { ActionLink } from '../ui/Button';
import { Card } from '../ui/Card';

export function EbookPreviewSection() {
  const { ebook } = useSiteData();
  const { t } = useLanguage();

  return (
    <RevealSection>
      <section id="ebook-preview" className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Card padding="lg" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center sm:p-10">
            <div className="lg:col-span-4 max-w-xs mx-auto w-full">
              <div className="aspect-[3/4] overflow-hidden border border-[var(--border-hairline)]">
                <SafeImage
                  src={ebook.coverImage || ASSET_IMAGES.ebookCover}
                  alt={ebook.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-8 space-y-5">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-gold)] font-medium">
                07. Free Starter Guide
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
                {ebook.title}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {ebook.subtitle}
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                {ebook.topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <span className="text-[var(--accent-gold)]" aria-hidden="true">
                      ·
                    </span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <ActionLink to="/resources/ebook" variant="primary" size="lg">
                  <span>{t('ebook.cta')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </ActionLink>
                {!ebook.pdfReady && (
                  <span className="text-xs text-[var(--text-muted)]">
                    PDF upload &amp; email automation pending configuration
                  </span>
                )}
              </div>
            </div>
          </Card>
        </div>
      </section>
    </RevealSection>
  );
}
