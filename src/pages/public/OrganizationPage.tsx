import { ArrowRight, ExternalLink, Layers, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RevealSection } from '../../components/RevealSection';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { ActionLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NotificationMessage } from '../../components/ui/FeedbackStates';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { ASSET_IMAGES, STUDIO74_SERVICES } from '../../config/defaults';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';

export function OrganizationPage() {
  const { pages, settings } = useSiteData();
  const { trackEvent } = useConsentAnalytics();
  const journeyPage = pages['my-journey'];
  const studioUrl = sanitizeExternalUrl(settings.studio74Url || 'https://74-studio.com');

  return (
    <>
      <SeoHead
        path="/organization"
        title="Organization — Faith Heroic Generation (FHG), NeoLife & 74 Studio"
        description="Explore the community, mentorship ecosystem, and creative studio powering John Peter Pelumi's work across digital skills, NeoLife, and 74 Studio."
      />

      {/* Editorial Intro */}
      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-gold)] font-medium">
                Community &amp; Creative Ecosystem
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
                My Organization &amp; Ecosystem
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
                Sustainable growth rarely happens in isolation. John Peter Pelumi works across three
                clearly defined pillars: community mentorship inside Faith Heroic Generation (FHG),
                independent NeoLife wellness distribution, and creative media execution at 74 Studio.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <ActionLink to="/how-it-works" variant="primary" size="md">
                  <span>See How It Works</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </ActionLink>
                <ActionLink to="/business-opportunity" variant="secondary" size="md">
                  <span>Explore NeoLife Opportunity</span>
                </ActionLink>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <SafeImage
                  src={ASSET_IMAGES.studioReel1}
                  alt="74 Studio creative production & digital mentorship workspace"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pillar 1: Faith Heroic Generation (FHG) */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/45">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <SectionHeading
              kicker="01. Community &amp; Mentorship Structure"
              title={
                journeyPage?.sections?.fhgSectionTitle ||
                'Faith Heroic Generation (FHG)'
              }
              subtitle="The structured peer-learning system that shaped John Peter Pelumi's communication, discipline, and mentorship foundation."
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <Card padding="lg" className="lg:col-span-8 space-y-4">
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {journeyPage?.sections?.fhgSectionBody ||
                    'Faith Heroic Generation (FHG) focuses on digital skills, freelancing, network marketing, youth empowerment, leadership, and personal development. Per FHG’s own published sources: FHG’s main website reports that it was founded in 2016, has reached all 36 Nigerian states, and has trained more than 10,000 young people; a separate FHG team website reports more than 50,000 active members. These figures are organisation-reported and have not been independently audited or verified.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-hairline)] text-xs">
                  <div>
                    <span className="block font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                      2016
                    </span>
                    <span className="text-[var(--text-muted)]">Founded (organisation-reported)</span>
                  </div>
                  <div>
                    <span className="block font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                      36 States
                    </span>
                    <span className="text-[var(--text-muted)]">Reported Nigerian reach</span>
                  </div>
                  <div>
                    <span className="block font-mono text-base font-semibold text-[var(--text-primary)] tabular-nums">
                      10,000+
                    </span>
                    <span className="text-[var(--text-muted)]">Young people trained (FHG-reported)</span>
                  </div>
                </div>
              </Card>

              <div className="lg:col-span-4 space-y-4">
                <NotificationMessage
                  tone="info"
                  title="Transparent Attribution"
                  message="John Peter Pelumi is a participant and mentor within the Faith Heroic Generation (FHG) community—not its founder. This website is his independent personal platform."
                />
                <Link
                  to="/my-journey"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold)]"
                >
                  <span>Read John&apos;s Full Story with FHG</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Pillar 2: NeoLife & Pillar 3: 74 Studio */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card variant="neolife" padding="lg" className="flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-neolife)]">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>02. Wellness &amp; Business Network</span>
                  </div>
                  <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                    Independent NeoLife Distributorship
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Connecting customers with whole-food nutrition, wellness, home care, and skincare
                    products while mentoring new partners on honest customer care, product knowledge,
                    and team discipline.
                  </p>
                  <ul className="space-y-2 text-xs text-[var(--text-secondary)] border-t border-[var(--border-hairline)] pt-4">
                    <li className="flex items-start gap-2">
                      <Users className="w-3.5 h-3.5 text-[var(--accent-neolife)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Supportive onboarding and one-on-one orientation before joining</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Layers className="w-3.5 h-3.5 text-[var(--accent-neolife)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Strict compliance: no medical cure claims or guaranteed income promises</span>
                    </li>
                  </ul>
                </div>
                <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--border-hairline)]">
                  <Link
                    to="/products"
                    className="text-sm font-medium text-[var(--accent-neolife)] hover:underline underline-offset-4 inline-flex items-center gap-1.5"
                  >
                    <span>Browse NeoLife Products</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/business-opportunity"
                    className="text-sm font-medium text-[var(--text-primary)] hover:underline underline-offset-4"
                  >
                    Opportunity Details
                  </Link>
                </div>
              </Card>

              <Card padding="lg" className="flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                    <Layers className="w-4 h-4" aria-hidden="true" />
                    <span>03. Creative &amp; Digital Division</span>
                  </div>
                  <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                    74 Studio — Visual &amp; AI Media Production
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Founded by John Peter Pelumi to translate modern AI and creative tools into real
                    client productions for artists, brands, and founders.
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)] border-t border-[var(--border-hairline)] pt-4">
                    {STUDIO74_SERVICES.map((svc) => (
                      <li key={svc} className="flex items-start gap-2">
                        <span className="text-[var(--accent-gold)]" aria-hidden="true">
                          ·
                        </span>
                        <span>{svc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--border-hairline)]">
                  <Link
                    to="/creative-work"
                    className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-gold)] inline-flex items-center gap-1.5"
                  >
                    <span>View Studio Showcase</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {studioUrl && (
                    <a
                      href={studioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('studio74_click', '/organization', 'org-card')}
                      className="text-sm font-medium text-[var(--accent-gold)] hover:underline underline-offset-4 inline-flex items-center gap-1.5"
                    >
                      <span>Visit 74-studio.com</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Final Conversion CTA */}
      <section>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Want to Explore Which Pathway Fits You?
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Start with our Books &amp; Resources library or request a guided orientation call.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <ActionLink to="/resources" variant="secondary" size="md">
              <span>Books &amp; Resources</span>
            </ActionLink>
            <ActionLink to="/how-it-works" variant="primary" size="md">
              <span>Apply for Orientation</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ActionLink>
          </div>
        </div>
      </section>
    </>
  );
}
