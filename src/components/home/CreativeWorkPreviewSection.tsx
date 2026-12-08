import { useState } from 'react';
import { ArrowRight, ExternalLink, Film, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ASSET_IMAGES, STUDIO74_SERVICES } from '../../config/defaults';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';
import type { CreativeProject } from '../../types/platform';
import { ProjectLightboxModal } from '../ProjectLightboxModal';
import { RevealSection } from '../RevealSection';
import { SafeImage } from '../SafeImage';
import { Card } from '../ui/Card';
import { SkeletonBlock } from '../ui/FeedbackStates';
import { SectionHeading } from '../ui/SectionHeading';

const EMPTY_FEATURED_SLOTS = [
  {
    slot: '01',
    discipline: '3D Music Videos & Visual Direction',
    note: 'Awaiting selection of featured project 01 in Admin.',
    backdrop: ASSET_IMAGES.studioReel1,
  },
  {
    slot: '02',
    discipline: 'AI-Assisted Music Videos & 2D Animation',
    note: 'Awaiting selection of featured project 02 in Admin.',
    backdrop: ASSET_IMAGES.studioReel2,
  },
  {
    slot: '03',
    discipline: 'Short-Form Editing, UGC Ads & Cover Artwork',
    note: 'Awaiting selection of featured project 03 in Admin.',
    backdrop: ASSET_IMAGES.studioReel1,
  },
] as const;

export function CreativeWorkPreviewSection() {
  const { settings, projects, loading } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();
  const [selectedProject, setSelectedProject] = useState<CreativeProject | null>(null);

  const featuredProjects = projects
    .filter((p) => p.published && p.featured)
    .sort((a, b) => (a.displayOrder || 1) - (b.displayOrder || 1))
    .slice(0, 3);

  const studioUrl = sanitizeExternalUrl(settings.studio74Url || 'https://74-studio.com');

  return (
    <RevealSection>
      <section
        id="creative-work"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/55"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-8">
          <SectionHeading
            kicker="06. 74 Studio Creative Portfolio"
            title={t('creative.title')}
            subtitle="74 Studio is John Peter Pelumi's independent creative studio serving musicians, artists, and brands worldwide across visual production, motion, and release campaigns."
            actions={
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/creative-work"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors whitespace-nowrap"
                >
                  <span>Full Portfolio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <a
                  href={studioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('studio74_click', '/')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors whitespace-nowrap"
                >
                  <span>{t('creative.ctaExplore')}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            }
          />

          {/* 7 Official 74 Studio Service Disciplines */}
          <div
            aria-label="74 Studio creative service categories"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)] border-y border-[var(--border-hairline)] py-3.5"
          >
            {STUDIO74_SERVICES.map((service, idx) => (
              <Link
                key={service}
                to={`/creative-work?category=${encodeURIComponent(service)}`}
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {idx > 0 && (
                  <span className="mr-4 text-[var(--accent-gold)]" aria-hidden="true">
                    ·
                  </span>
                )}
                {service}
              </Link>
            ))}
          </div>

          {/* Showcase Content: Loading / 3 Selected Featured Projects / Honest Empty State */}
          {loading && projects.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              <SkeletonBlock className="h-80" />
              <SkeletonBlock className="h-80" />
              <SkeletonBlock className="h-80" />
            </div>
          ) : featuredProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {featuredProjects.map((project) => {
                const safeExternal = sanitizeExternalUrl(project.externalUrl);
                const hasVideo = Boolean(sanitizeExternalUrl(project.videoPreviewUrl));
                const metaText = [project.category, project.clientName].filter(Boolean).join(' · ');

                return (
                  <Card
                    key={project.id}
                    variant="studio"
                    padding="none"
                    interactive
                    className="flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        aria-label={`Preview ${project.title}`}
                        className="w-full text-left relative aspect-[4/3] overflow-hidden border-b border-[var(--border-hairline)] bg-[#0A1324] group block"
                      >
                        <SafeImage
                          src={project.thumbnailUrl}
                          alt={project.title}
                          fallbackLabel={project.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        {hasVideo && (
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0A1324]/90 text-[#F5F2EB] text-xs font-medium border border-white/15">
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Preview Reel</span>
                          </span>
                        )}
                      </button>

                      <div className="p-5 sm:p-6 space-y-2">
                        <p className="text-xs text-[var(--text-muted)] truncate" title={metaText}>
                          {metaText}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                          {project.title}
                        </h3>
                        {project.description && (
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                            {project.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="text-xs font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold)] transition-colors"
                      >
                        {hasVideo ? 'Watch Preview' : 'Preview Details'}
                      </button>

                      {safeExternal ? (
                        <a
                          href={safeExternal}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent('studio74_click', '/', project.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap"
                        >
                          <span>{t('creative.viewProject')}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                          Link pending
                        </span>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {EMPTY_FEATURED_SLOTS.map((item) => (
                  <div
                    key={item.slot}
                    className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-col justify-between overflow-hidden"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-[var(--border-hairline)] bg-[#0A1324]">
                      <SafeImage
                        src={item.backdrop}
                        alt={`74 Studio visual showcase slot ${item.slot}`}
                        fallbackLabel={`74 Studio · Slot ${item.slot}`}
                        className="w-full h-full object-cover opacity-55"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/90 via-[#0A1324]/45 to-transparent"
                      />
                      <div className="absolute inset-x-4 bottom-4 text-[#F5F2EB] space-y-1">
                        <p className="text-xs font-mono text-[#D4AF5A]">
                          Featured Slot {item.slot} · Pending
                        </p>
                        <p className="text-sm font-medium leading-snug">{item.discipline}</p>
                      </div>
                    </div>

                    <div className="p-5 space-y-2">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {item.note}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        No fabricated projects displayed — authorized portfolio work appears here once
                        published.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Creative Services Enquiry Strip */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Film className="w-5 h-5 text-[var(--accent-gold)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Looking for music visuals, animation, cover art, or brand video production?
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Visit{' '}
                  <a
                    href={studioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-[var(--text-primary)]"
                  >
                    74-studio.com
                  </a>{' '}
                  or send a creative services enquiry directly.
                </p>
              </div>
            </div>
            <Link
              to="/contact?category=Creative%20work"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Enquire About Creative Services</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <ProjectLightboxModal
        project={selectedProject}
        studioUrl={studioUrl}
        sourcePath="/"
        onClose={() => setSelectedProject(null)}
      />
    </RevealSection>
  );
}
