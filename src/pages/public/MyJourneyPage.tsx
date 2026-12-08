import { Link } from 'react-router-dom';
import { RevealSection } from '../../components/RevealSection';
import { SeoHead } from '../../components/SeoHead';
import { PERSONAL_GROWTH_EXPERIENCES, VERIFIED_ACHIEVEMENTS } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';

export function MyJourneyPage() {
  const { pages } = useSiteData();
  const page = pages['my-journey'];

  return (
    <>
      <SeoHead
        path="/my-journey"
        title={page?.seoTitle || 'My Journey'}
        description={
          page?.seoDescription ||
          'The authentic personal journey of John Peter Pelumi across freelancing setbacks, Faith Heroic Generation (FHG), and personal growth.'
        }
      />

      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-4">
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Personal Story
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            {page?.title || 'My Journey'}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            {page?.subtitle ||
              'An honest account of three years of independent trial, financial setbacks, finding mentorship, and steady personal development.'}
          </p>
        </div>
      </section>

      {/* Narrative Chapters */}
      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          <div className="space-y-3">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Chapter 01 · Early Independent Years
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Three Years Trying to Build Traction Alone
            </h2>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">
              {page?.sections?.earlyYears}
            </p>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-10 space-y-3">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Chapter 02 · Structured Mentorship &amp; FHG
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Discovering Faith Heroic Generation (FHG)
            </h2>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">
              {page?.sections?.fhgDiscovery}
            </p>
          </div>
        </div>
      </section>

      {/* FHG Attributed Background */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/60">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Attributed Organisational Reference
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                {page?.sections?.fhgSectionTitle || 'Organisational Context: Faith Heroic Generation (FHG)'}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {page?.sections?.fhgSectionBody}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Source: FHG Main Website (Organisation-Reported)
                </p>
                <p className="font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  Founded 2016 · 36 States · 10,000+ Trained
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  FHG’s main website reports reaching all 36 Nigerian states and training more than 10,000 young people. Not independently audited.
                </p>
              </div>
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Source: Separate FHG Team Website (Organisation-Reported)
                </p>
                <p className="font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  50,000+ Active Members
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  A separate FHG team website reports more than 50,000 active members. Reported separately and not independently audited or verified.
                </p>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Personal Growth & Verified Achievements */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium mb-1">
                  Personal Experience
                </p>
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  Personal Growth Over Time
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                {PERSONAL_GROWTH_EXPERIENCES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-[var(--accent-gold)]">·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium mb-1">
                  User-Reported Milestones
                </p>
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  Practical Achievements
                </h2>
              </div>
              <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                {VERIFIED_ACHIEVEMENTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-[var(--accent-gold)]">·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap gap-3">
                <Link
                  to="/creative-work"
                  className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)]"
                >
                  View 74 Studio Showcase
                </Link>
                <Link
                  to="/contact"
                  className="text-xs font-medium underline underline-offset-4 text-[var(--accent-gold)]"
                >
                  Connect with John Peter Pelumi
                </Link>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>
    </>
  );
}
