import { SeoHead } from '../../components/SeoHead';
import { DEFAULT_PAGES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';

interface LegalPageProps {
  slug: 'privacy-policy' | 'terms' | 'cookie-policy';
}

export function LegalPage({ slug }: LegalPageProps) {
  const { pages } = useSiteData();
  const page = pages[slug] || DEFAULT_PAGES[slug];

  return (
    <>
      <SeoHead
        path={`/${slug}`}
        title={page.title}
        description={page.subtitle}
      />

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
        <div className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Legal &amp; Compliance
          </p>
          <h1 className="font-display text-4xl font-semibold text-[var(--text-primary)]">
            {page.title}
          </h1>
          {page.subtitle && (
            <p className="text-base text-[var(--text-secondary)]">{page.subtitle}</p>
          )}
        </div>

        <div className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
          {page.sections?.body}
        </div>
      </section>
    </>
  );
}
