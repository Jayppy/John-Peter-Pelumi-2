import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AboutSection } from '../../components/home/AboutSection';
import { ContactPreviewSection } from '../../components/home/ContactPreviewSection';
import { CreativeWorkPreviewSection } from '../../components/home/CreativeWorkPreviewSection';
import { EbookPreviewSection } from '../../components/home/EbookPreviewSection';
import { HeroSection } from '../../components/home/HeroSection';
import { HowItWorksSection } from '../../components/home/HowItWorksSection';
import { JourneyAchievementsSection } from '../../components/home/JourneyAchievementsSection';
import { NeoLifePreviewSection } from '../../components/home/NeoLifePreviewSection';
import { PathwaysSection } from '../../components/home/PathwaysSection';
import { ResourcesInsightsPreviewSection } from '../../components/home/ResourcesInsightsPreviewSection';
import { RevealSection } from '../../components/RevealSection';
import { SeoHead } from '../../components/SeoHead';
import { ActionLink } from '../../components/ui/Button';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { ASSET_IMAGES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';

export function HomePage() {
  const { pages } = useSiteData();
  const homePage = pages.home;

  return (
    <>
      <SeoHead
        path="/"
        title={homePage?.seoTitle || 'John Peter Pelumi – Entrepreneur & Freelancer'}
        description={
          homePage?.seoDescription ||
          'Personal brand, digital skills education, NeoLife product discovery, 74 Studio creative showcase, and free AI starter guide.'
        }
        image={ASSET_IMAGES.studioPortrait}
      />

      <HeroSection />
      <AboutSection />
      <PathwaysSection />
      <HowItWorksSection />
      <JourneyAchievementsSection />
      <NeoLifePreviewSection />

      {/* Organization & Business Opportunity Preview Band */}
      <RevealSection>
        <section
          id="business-opportunity-preview"
          className="border-b border-[var(--border-hairline)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <SectionHeading
              kicker="05B. Organization &amp; Opportunity"
              title="Faith Heroic Generation (FHG) &amp; the NeoLife Business Opportunity"
              subtitle="Built around genuine product knowledge, customer relationships, education, and supportive team mentorship. Review full disclosures and organization context before making any commitment—no income guarantees are implied."
            />
            <div className="flex flex-wrap gap-3 shrink-0">
              <ActionLink to="/organization" variant="primary" size="lg">
                <span>Explore Organization</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </ActionLink>
              <Link
                to="/business-opportunity"
                className="inline-flex items-center px-5 py-3 text-sm font-medium border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors whitespace-nowrap"
              >
                NeoLife Opportunity
              </Link>
            </div>
          </div>
        </section>
      </RevealSection>

      <CreativeWorkPreviewSection />
      <EbookPreviewSection />
      <ResourcesInsightsPreviewSection />
      <ContactPreviewSection />
    </>
  );
}
