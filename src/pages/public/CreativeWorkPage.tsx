import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Film, Play, RotateCcw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EnquiryForm } from '../../components/EnquiryForm';
import { ProjectLightboxModal } from '../../components/ProjectLightboxModal';
import { RevealSection } from '../../components/RevealSection';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { Card } from '../../components/ui/Card';
import { EmptyState, SkeletonBlock } from '../../components/ui/FeedbackStates';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { ASSET_IMAGES, STUDIO74_SERVICES } from '../../config/defaults';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';
import type { CreativeProject } from '../../types/platform';

const EMPTY_PORTFOLIO_SLOTS = [
  {
    slot: '01',
    focus: 'Featured Slot 01 · Music Visuals & Direction',
    backdrop: ASSET_IMAGES.studioReel1,
  },
  {
    slot: '02',
    focus: 'Featured Slot 02 · 2D / 3D Motion & Animation',
    backdrop: ASSET_IMAGES.studioReel2,
  },
  {
    slot: '03',
    focus: 'Featured Slot 03 · Campaigns, UGC & Cover Art',
    backdrop: ASSET_IMAGES.studioReel1,
  },
] as const;

export function CreativeWorkPage() {
  const { projects, settings, loading } = useSiteData();
  const { trackEvent } = useConsentAnalytics();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProject, setSelectedProject] = useState<CreativeProject | null>(null);

  const activeCategoryParam = searchParams.get('category') || 'all';
  const [activeCategory, setActiveCategory] = useState<string>(activeCategoryParam);

  useEffect(() => {
    setActiveCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    const next = new URLSearchParams(searchParams);
    if (category === 'all') {
      next.delete('category');
    } else {
      next.set('category', category);
    }
    setSearchParams(next, { replace: true });
  };

  const studioUrl = sanitizeExternalUrl(settings.studio74Url || 'https://74-studio.com');

  const sortedPublished = useMemo(
    () =>
      projects
        .filter((p) => p.published)
        .sort((a, b) => (a.displayOrder || 1) - (b.displayOrder || 1)),
    [projects]
  );

  const featuredThree = useMemo(
    () => sortedPublished.filter((p) => p.featured).slice(0, 3),
    [sortedPublished]
  );

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'all') return sortedPublished;
    const norm = activeCategory.trim().toLowerCase();
    return sortedPublished.filter((p) => {
      const cat = (p.category || '').trim().toLowerCase();
      return cat === norm || cat.includes(norm) || norm.includes(cat);
    });
  }, [sortedPublished, activeCategory]);

  const extraCategories = useMemo(() => {
    const officialLower = new Set(STUDIO74_SERVICES.map((s) => s.toLowerCase()));
    const custom: string[] = [];
    sortedPublished.forEach((p) => {
      const c = (p.category || '').trim();
      if (c && !officialLower.has(c.toLowerCase()) && !custom.includes(c)) {
        custom.push(c);
      }
    });
    return custom;
  }, [sortedPublished]);

  const renderProjectCard = (project: CreativeProject) => {
    const safeExternal = sanitizeExternalUrl(project.externalUrl);
    const hasVideo = Boolean(sanitizeExternalUrl(project.videoPreviewUrl));
    const metaParts = [
      project.category,
      project.clientName || '',
      project.featured ? 'Featured' : '',
    ].filter(Boolean);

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
                <span>Video Preview</span>
              </span>
            )}
          </button>

          <div className="p-6 space-y-2.5">
            <p className="text-xs text-[var(--text-muted)] leading-snug">
              {metaParts.join(' · ')}
            </p>
            <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              {project.title}
            </h3>
            {project.description ? (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {project.description}
              </p>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Project summary pending update.
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedProject(project)}
            className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors"
          >
            {hasVideo ? 'Watch Preview' : 'Inspect Work'}
          </button>

          {safeExternal ? (
            <a
              href={safeExternal}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('studio74_click', '/creative-work', project.id)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap"
            >
              <span>View Project</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
              Project link pending
            </span>
          )}
        </div>
      </Card>
    );
  };

  return (
    <>
      <SeoHead
        path="/creative-work"
        title="74 Studio — Creative Portfolio | John Peter Pelumi"
        description="Explore 74 Studio, John Peter Pelumi's independent creative studio serving musicians, artists, and brands worldwide across music videos, animation, UGC ads, and cover artwork."
      />

      {/* Distinct 74 Studio Creative Hero */}
      <section className="border-b border-[var(--border-hairline)] bg-[#0A1324] text-[#F5F2EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs uppercase tracking-[0.2em] text-[#D4AF5A] font-medium">
                  Independent Creative Studio · Founded by John Peter Pelumi
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#F5F2EB]">
                  74 Studio
                </h1>
                <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-2xl">
                  74 Studio is an independent creative studio serving musicians, recording artists,
                  and consumer brands worldwide with direction, motion, and promotional visuals
                  built for modern digital releases.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={studioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('studio74_click', '/creative-work')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#D4AF5A] text-[#0A1324] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>Explore 74 Studio</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="#studio-enquiry"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-[#334155] text-[#F5F2EB] hover:border-[#D4AF5A] transition-colors whitespace-nowrap"
                >
                  <span>Enquire About Creative Services</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Dual Visual Studio Direction Frames */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-4 items-stretch">
              <div className="relative border border-white/15 bg-[#111C33] overflow-hidden min-h-[220px]">
                <SafeImage
                  src={ASSET_IMAGES.studioReel1}
                  alt="74 Studio motion and music visual direction atmosphere"
                  fallbackLabel="74 Studio Direction"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/85 via-transparent to-transparent"
                />
                <p className="absolute bottom-3 left-3 right-3 text-xs text-[#E2DDD5]">
                  Motion &amp; Music Visuals
                </p>
              </div>
              <div className="relative border border-white/15 bg-[#111C33] overflow-hidden min-h-[220px]">
                <SafeImage
                  src={ASSET_IMAGES.studioReel2}
                  alt="74 Studio 3D production and brand visual artwork environment"
                  fallbackLabel="74 Studio Artwork"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/85 via-transparent to-transparent"
                />
                <p className="absolute bottom-3 left-3 right-3 text-xs text-[#E2DDD5]">
                  3D, Artwork &amp; Campaigns
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Service Disciplines & Filter Bar */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <SectionHeading
              kicker="Studio Capabilities"
              title="Core Creative Disciplines"
              subtitle="Select any discipline below to filter published showcase entries, or visit 74-studio.com for full studio representation."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STUDIO74_SERVICES.map((service, idx) => {
                const isSelected = activeCategory.toLowerCase() === service.toLowerCase();
                return (
                  <button
                    key={service}
                    type="button"
                    onClick={() => handleCategoryChange(isSelected ? 'all' : service)}
                    aria-pressed={isSelected}
                    className={`text-left border p-5 space-y-1.5 transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent-gold)]'
                    }`}
                  >
                    <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                      0{idx + 1}.
                    </span>
                    <p className="text-sm font-medium text-[var(--text-primary)]">{service}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {isSelected ? 'Showing matching work · Click to clear' : 'Filter portfolio'}
                    </p>
                  </button>
                );
              })}

              <a
                href={studioUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('studio74_click', '/creative-work')}
                className="text-left border border-[var(--border-hairline)] bg-[#0A1324] text-[#F5F2EB] p-5 flex flex-col justify-between gap-3 hover:border-[#D4AF5A] transition-colors"
              >
                <span className="text-xs font-mono text-[#D4AF5A]">Official Site</span>
                <div>
                  <p className="text-sm font-medium">Explore 74 Studio</p>
                  <p className="text-xs text-[#CBD5E1] mt-0.5 inline-flex items-center gap-1">
                    <span>74-studio.com</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </p>
                </div>
              </a>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Portfolio Showcase Section */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                  Selected Works
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
                  {activeCategory === 'all'
                    ? 'Featured & Published 74 Studio Projects'
                    : activeCategory}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                    activeCategory === 'all'
                      ? 'border-[var(--accent-navy)] bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All Work ({sortedPublished.length})
                </button>
                {[...STUDIO74_SERVICES, ...extraCategories].map((cat) => {
                  const isActive = activeCategory.toLowerCase() === cat.toLowerCase();
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-[var(--accent-navy)] bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {loading && sortedPublished.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                <SkeletonBlock className="h-96" />
                <SkeletonBlock className="h-96" />
                <SkeletonBlock className="h-96" />
              </div>
            ) : sortedPublished.length === 0 ? (
              <div className="space-y-8">
                <EmptyState
                  title="Featured 74 Studio Projects Pending"
                  description="No portfolio entries have been published yet. Up to three manually selected featured projects—plus full category work—will appear here once added by the administrator. No placeholder client names or fabricated credits are displayed."
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <a
                        href={studioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent('studio74_click', '/creative-work')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
                      >
                        <span>Explore 74 Studio</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                      <a
                        href="#studio-enquiry"
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
                      >
                        <span>Request Creative Services</span>
                      </a>
                    </div>
                  }
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {EMPTY_PORTFOLIO_SLOTS.map((slot) => (
                    <div
                      key={slot.slot}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden"
                    >
                      <div className="relative aspect-[4/3] bg-[#0A1324] border-b border-[var(--border-hairline)]">
                        <SafeImage
                          src={slot.backdrop}
                          alt={slot.focus}
                          fallbackLabel={slot.focus}
                          className="w-full h-full object-cover opacity-45"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/90 via-[#0A1324]/45 to-transparent"
                        />
                        <div className="absolute inset-x-4 bottom-4 text-[#F5F2EB] space-y-1">
                          <p className="text-xs font-mono text-[#D4AF5A]">
                            Showcase Slot {slot.slot} · Empty
                          </p>
                          <p className="text-sm font-medium">{slot.focus}</p>
                        </div>
                      </div>
                      <div className="p-4 text-xs text-[var(--text-muted)]">
                        Ready for admin upload (cover artwork, video preview, client/artist credit,
                        and verified external URL).
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : filteredProjects.length === 0 ? (
              <EmptyState
                title={`No Published Work in "${activeCategory}" Yet`}
                description="Published 74 Studio projects assigned to this discipline will appear here automatically. Reset the filter to view other published studio work."
                action={
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('all')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show All Published Projects</span>
                  </button>
                }
              />
            ) : (
              <div className="space-y-12">
                {activeCategory === 'all' && featuredThree.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Featured Selection ({featuredThree.length} of 3 Featured Slots)
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                      {featuredThree.map(renderProjectCard)}
                    </div>
                  </div>
                )}

                {activeCategory === 'all' ? (
                  sortedPublished.filter((p) => !featuredThree.some((f) => f.id === p.id)).length >
                    0 && (
                    <div className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
                      <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Additional Studio Portfolio Works
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                        {sortedPublished
                          .filter((p) => !featuredThree.some((f) => f.id === p.id))
                          .map(renderProjectCard)}
                      </div>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                    {filteredProjects.map(renderProjectCard)}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </RevealSection>

      {/* Creative Services Enquiry CTA & Embedded Form */}
      <RevealSection>
        <section id="studio-enquiry" className="bg-[var(--bg-surface)]/45">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-5">
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <span>Commission Creative Work</span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
                  Interested in working with 74 Studio?
                </h2>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  Whether you are an independent artist preparing a music release or a brand needing
                  short-form edits and UGC advertisements, share your project scope below or explore
                  more directly on the official 74 Studio website.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={studioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('studio74_click', '/creative-work')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <span>Explore 74 Studio</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    to="/contact?category=Creative%20work"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors whitespace-nowrap"
                  >
                    <span>Open Contact Page</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <EnquiryForm
                  defaultCategory="Creative work"
                  eventOverride="studio74_enquiry_submit"
                />
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      <ProjectLightboxModal
        project={selectedProject}
        studioUrl={studioUrl}
        sourcePath="/creative-work"
        onClose={() => setSelectedProject(null)}
      />
    </>
  );
}
