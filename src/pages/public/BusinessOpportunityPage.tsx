import { ArrowDown, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EnquiryForm } from '../../components/EnquiryForm';
import { RevealSection } from '../../components/RevealSection';
import { SeoHead } from '../../components/SeoHead';
import { Card } from '../../components/ui/Card';
import { NotificationMessage } from '../../components/ui/FeedbackStates';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';

export function BusinessOpportunityPage() {
  const { pages, settings } = useSiteData();
  const { trackEvent } = useConsentAnalytics();
  const page = pages['business-opportunity'];
  const registerUrl = sanitizeExternalUrl(settings.neolifeRegisterUrl);

  return (
    <>
      <SeoHead
        path="/business-opportunity"
        title={page?.seoTitle || 'NeoLife Business Opportunity'}
        description={
          page?.seoDescription ||
          'Transparent overview of the NeoLife business opportunity, product knowledge, customer development, leadership, and disclosures.'
        }
      />

      {/* Hero Overview */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--accent-neolife-soft)]/40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-neolife)] font-semibold">
            NeoLife Business Opportunity Overview
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            {page?.title || 'The NeoLife Business Opportunity'}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            {page?.sections?.overview ||
              'Explore how independent NeoLife distributorship brings together genuine product knowledge, customer development, relationship-building, supportive team development, and steady personal leadership.'}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
            >
              <span>Learn How It Works</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="#opportunity-enquiry"
              className="px-5 py-2.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors"
            >
              Interested in Learning More?
            </a>
            {registerUrl && (
              <a
                href={registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('register_click', '/business-opportunity')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90"
              >
                <span>Official Registration Link</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Six Core Pillars of the Opportunity */}
      <section id="how-it-works" className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <SectionHeading
            kicker="01. What You Explore"
            accent="neolife"
            title="Key Areas of the Business Opportunity"
            subtitle="Every visitor is invited to evaluate the model calmly, review official terms directly, and ask practical questions first."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">01.</span>
              <h2 className="font-display text-2xl font-semibold">The Business Model</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Independent distributors share NeoLife wellness, nutrition, home care, and skincare
                products directly with customers and support others who choose to build customer
                networks.
              </p>
            </Card>
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">02.</span>
              <h2 className="font-display text-2xl font-semibold">Product Knowledge</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Sustainable distribution begins with accurate, responsible product understanding—no
                exaggerated health promises or unsupported claims.
              </p>
            </Card>
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">03.</span>
              <h2 className="font-display text-2xl font-semibold">Customer Development</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Focusing on attentive retail customer service, helpful recommendations, and long-term
                trust rather than one-off pressure tactics.
              </p>
            </Card>
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">04.</span>
              <h2 className="font-display text-2xl font-semibold">Relationship-Building</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Progress grows through respectful communication, listening well, and maintaining
                dependable professional relationships.
              </p>
            </Card>
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">05.</span>
              <h2 className="font-display text-2xl font-semibold">Team Development</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Collaborating within structured training sessions, sharing practical experience, and
                helping new team members build consistent daily habits.
              </p>
            </Card>
            <Card padding="lg" className="space-y-2.5">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">06.</span>
              <h2 className="font-display text-2xl font-semibold">Leadership &amp; Personal Growth</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Gradually developing communication confidence, accountability, and mentorship capacity
                through real participation and effort.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Personal Introduction & Honest Two-Pathway Contrast */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
            <SectionHeading
              kicker="02. Personal Introduction"
              title="Why John Shares Both Digital Skills &amp; Business Development"
              subtitle="John Peter Pelumi enjoys helping young and ambitious people explore digital skills, entrepreneurship, and business development. While complementary in developing discipline and leadership, these two pathways operate under different business models."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              <Card padding="lg" className="space-y-3">
                <span className="text-xs font-mono text-[var(--accent-gold)]">Pathway A — Different Model</span>
                <h3 className="font-display text-2xl font-semibold">
                  Freelancing &amp; Digital Skills
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Centered on learning practical digital skills, packaging client services, and
                  working independently or through studios like 74 Studio. Earnings depend on client
                  demand, skill quality, and delivery.
                </p>
                <Link
                  to="/what-i-do"
                  className="inline-block text-xs font-medium underline underline-offset-4 text-[var(--text-primary)]"
                >
                  Explore Digital Skills Pathway
                </Link>
              </Card>

              <Card variant="neolife" padding="lg" className="space-y-3">
                <span className="text-xs font-mono text-[var(--accent-neolife)]">
                  Pathway B — This Page
                </span>
                <h3 className="font-display text-2xl font-semibold">
                  NeoLife Network Marketing &amp; Business Development
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Centered on independent product distribution, customer relationships, and team
                  training within NeoLife. Outcomes depend entirely on individual effort, market
                  conditions, customer demand, and official NeoLife business requirements.
                </p>
                <Link
                  to="/products"
                  className="inline-block text-xs font-medium underline underline-offset-4 text-[var(--accent-neolife)]"
                >
                  Explore NeoLife Product Catalogue
                </Link>
              </Card>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Responsible Expectations & Pending Official Materials */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Transparent Expectations &amp; Required Disclosures
            </h2>

            <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
              <p>
                {page?.sections?.disclosure ||
                  'This is an independent personal distributor website and not the official NeoLife corporate website. Individual results vary widely and depend on personal effort, time, consistency, customer demand, market conditions, and applicable business requirements.'}
              </p>
              <p>
                Nothing on this website promises guaranteed income, financial freedom, employment,
                instant success, or identical results for every participant.
              </p>
            </div>

            <NotificationMessage
              tone="info"
              title="Official Terms, Costs &amp; Compensation Materials — Pending Confirmation"
              message={
                registerUrl
                  ? 'Joining costs, distributor requirements, commission structures, and official compensation terms are governed strictly by official NeoLife documentation accessible via the approved registration portal.'
                  : 'No joining costs, starter-pack prices, compensation figures, commissions, or qualification rules are fabricated on this site. Exact registration links and official NeoLife terms will be linked here directly once verified and supplied by the owner.'
              }
            />
          </div>
        </section>
      </RevealSection>

      {/* Enquiry CTA & Form (No automatic NeoLife registration) */}
      <section id="opportunity-enquiry">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-[var(--accent-neolife)] font-semibold">
              Transparent Enquiry Process
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
              Interested in learning more about the opportunity?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Send your questions using the enquiry form below. Submitting this form starts a
              conversation with John Peter Pelumi—it does not automatically register you or submit an
              application to NeoLife.
            </p>
          </div>
          <EnquiryForm
            defaultCategory="Business opportunity"
            eventOverride="opportunity_enquiry"
          />
        </div>
      </section>
    </>
  );
}
