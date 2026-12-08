import { Link } from 'react-router-dom';
import { RevealSection } from '../../components/RevealSection';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { ASSET_IMAGES, CORE_VALUES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';

export function AboutPage() {
  const { pages, settings } = useSiteData();
  const page = pages.about;

  return (
    <>
      <SeoHead
        path="/about"
        title={page?.seoTitle || 'About John Peter Pelumi'}
        description={
          page?.seoDescription ||
          'Learn about John Peter Pelumi, his values, freelancing & entrepreneurship work, and long-term vision.'
        }
      />

      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Personal Introduction
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
                {page?.title || 'About John Peter Pelumi'}
              </h1>
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {page?.sections?.intro ||
                  'I am John Peter Pelumi—an entrepreneur, freelancer, and founder of 74 Studio. My work focuses on helping people develop practical digital capabilities, understand sustainable business models, and grow into disciplined, service-minded leaders.'}
              </p>
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {page?.sections?.approach ||
                  'I believe real progress comes from consistent learning, honest mentorship, and practical execution—never from shortcuts or exaggerated promises.'}
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[4/5] max-w-md mx-auto overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <SafeImage
                  src={settings.portraitUrl || ASSET_IMAGES.studioPortrait}
                  alt={settings.portraitAlt || 'John Peter Pelumi studio portrait'}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-3xl space-y-4">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Long-Term Vision
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                Building Leaders and Practical Opportunity
              </h2>
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {page?.sections?.vision ||
                  'To build an empire of young and ambitious people that empowers people, develops capable leaders, and contributes to reducing poverty and unemployment in Nigeria, Africa and globally.'}
              </p>
            </div>
          </div>
        </section>
      </RevealSection>

      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl mb-10 space-y-2">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Guiding Principles
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                Core Values
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CORE_VALUES.map((val, idx) => (
                <div
                  key={val.name}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-2"
                >
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    0{idx + 1}.
                  </span>
                  <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {val.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {val.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      <RevealSection>
        <section>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Continue Exploring
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Read the full personal story or explore current pathways.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/my-journey"
                className="px-5 py-2.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors"
              >
                Explore My Journey
              </Link>
              <Link
                to="/what-i-do"
                className="px-5 py-2.5 text-sm font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
              >
                Discover What I Do
              </Link>
            </div>
          </div>
        </section>
      </RevealSection>
    </>
  );
}
