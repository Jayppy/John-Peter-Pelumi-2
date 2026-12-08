import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CORE_VALUES } from '../../config/defaults';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { RevealSection } from '../RevealSection';
import { SectionHeading } from '../ui/SectionHeading';

export function AboutSection() {
  const { pages } = useSiteData();
  const { t } = useLanguage();
  const homePage = pages.home;

  return (
    <RevealSection>
      <section id="about-preview" className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <SectionHeading
                kicker="01. About Me &amp; Character"
                title={
                  homePage?.sections?.visionHeadline ||
                  'Helping people develop practical skills, explore real opportunities, and build lasting capability.'
                }
              />
            </div>

            <div className="lg:col-span-7 space-y-5">
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {homePage?.sections?.aboutPreviewSummary ||
                  'John Peter Pelumi is an entrepreneur and freelancer committed to helping everyday people learn practical digital skills, explore thoughtful opportunities, and grow with discipline and honesty.'}
              </p>
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {homePage?.sections?.visionBody ||
                  'His long-term ambition is to build an empire of young and ambitious people that develops capable leaders and contributes meaningfully to reducing poverty and unemployment in Nigeria, across Africa, and beyond.'}
              </p>

              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
                  Core Values
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
                  {CORE_VALUES.map((v, idx) => (
                    <span key={v.name}>
                      {idx > 0 && (
                        <span className="mr-4 text-[var(--accent-gold)]" aria-hidden="true">
                          ·
                        </span>
                      )}
                      {v.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold)] transition-colors"
                >
                  <span>{t('about.readMore')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </RevealSection>
  );
}
