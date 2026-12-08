import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../../contexts/SiteDataContext';
import { RevealSection } from '../RevealSection';
import { Card } from '../ui/Card';
import { SectionHeading } from '../ui/SectionHeading';

export function ResourcesInsightsPreviewSection() {
  const { settings, articles, resources } = useSiteData();

  const featuredArticles = articles.slice(0, 2);
  const featuredResources = resources.slice(0, 2);

  return (
    <RevealSection>
      <section id="resources-insights" className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
          <SectionHeading
            kicker="08. Resources &amp; Insights"
            title="Educational Guides &amp; Articles"
            subtitle={`Email access unlocks articles and guides once per device for ${
              settings.unlockDurationDays || 30
            } days without creating an account.`}
            actions={
              <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
                <Link
                  to="/resources"
                  className="underline underline-offset-4 hover:text-[var(--accent-gold)] whitespace-nowrap"
                >
                  Resources Library
                </Link>
                <Link
                  to="/blog"
                  className="underline underline-offset-4 hover:text-[var(--accent-gold)] whitespace-nowrap"
                >
                  Insights &amp; Blog
                </Link>
              </div>
            }
          />

          <p className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
            <span>
              Educational guides and insights published through the platform appear below.
            </span>
          </p>

          {featuredArticles.length > 0 || featuredResources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredArticles.map((art) => (
                <Link key={art.id} to={`/blog/${art.slug}`}>
                  <Card interactive padding="md" className="h-full space-y-2">
                    <p className="text-xs text-[var(--text-muted)]">
                      {art.category} · {art.isGated ? 'Email access required' : 'Open article'}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                      {art.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">{art.summary}</p>
                  </Card>
                </Link>
              ))}
              {featuredResources.map((res) => (
                <Link key={res.id} to="/resources">
                  <Card interactive padding="md" className="h-full space-y-2">
                    <p className="text-xs text-[var(--text-muted)]">
                      Resource · {res.category} · {res.isGated ? 'Email access required' : 'Open access'}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                      {res.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">{res.description}</p>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Card
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <p className="text-sm text-[var(--text-secondary)]">
                Articles and downloadable resources are ready to be published and gated cleanly once
                added via the Admin Console.
              </p>
              <div className="flex gap-4 shrink-0 text-xs font-medium">
                <Link to="/blog" className="underline underline-offset-4">
                  Visit Insights
                </Link>
                <Link to="/resources" className="underline underline-offset-4">
                  Visit Resources
                </Link>
              </div>
            </Card>
          )}
        </div>
      </section>
    </RevealSection>
  );
}
