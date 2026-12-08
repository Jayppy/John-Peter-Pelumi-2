import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EnquiryForm } from '../../components/EnquiryForm';
import { HowItWorksSection } from '../../components/home/HowItWorksSection';
import { RevealSection } from '../../components/RevealSection';
import { SeoHead } from '../../components/SeoHead';
import { Card } from '../../components/ui/Card';
import { SectionHeading } from '../../components/ui/SectionHeading';

const READINESS_FOR = [
  'Students and beginners ready to commit 45+ focused minutes daily to practical learning',
  'Aspiring freelancers who want structured portfolio habits instead of random tutorial hopping',
  'Individuals interested in ethical NeoLife product service and mentorship inside FHG',
  'Learners who value honest communication, patience, and consistent personal execution',
] as const;

const NOT_PROMISED = [
  'No instant wealth, automated passive income, or guaranteed monthly earnings',
  'No cryptocurrency speculation, Ponzi schemes, or shortcut financial promises',
  'No automatic client placement or NeoLife registration without your explicit consent',
  'No inflated health or medical treatment claims around any nutritional product',
] as const;

const WEEKLY_TIMELINE = [
  {
    week: 'Week 01',
    title: 'Explore & Choose One Direction',
    detail:
      'Read the Student Digital Starter Pack, identify one skill or pathway to focus on, and submit an orientation enquiry with your current background.',
  },
  {
    week: 'Week 02',
    title: 'Practice Core Workflows',
    detail:
      'Spend 45 minutes daily applying AI prompt frameworks, studying product fundamentals, or building foundational creative habits.',
  },
  {
    week: 'Week 03',
    title: 'Build Tangible Proof',
    detail:
      'Create sample outputs, practice one-on-one customer/client communication, and refine your work based on candid mentorship feedback.',
  },
  {
    week: 'Week 04',
    title: 'Serve & Stay Consistent',
    detail:
      'Begin responsible outreach to prospective clients or retail customers while reviewing progress weekly inside a disciplined routine.',
  },
] as const;

export function HowItWorksPage() {
  return (
    <>
      <SeoHead
        path="/how-it-works"
        title="How It Works — Guided Mentorship & Skill Pathways"
        description="Step-by-step orientation on working with John Peter Pelumi across practical digital skills, 74 Studio workflows, and NeoLife/FHG mentorship."
      />

      {/* Editorial Header */}
      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-gold)] font-medium">
            Guided Process &amp; Orientation
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            How Mentorship &amp; Training Works
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Whether you want to build practical digital skills and freelancing readiness, or understand
            the NeoLife business opportunity and Faith Heroic Generation (FHG) community training,
            every step is structured around clarity before commitment.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href="#orientation-apply"
              className="px-6 py-3 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors"
            >
              Apply for Orientation
            </a>
            <Link
              to="/organization"
              className="px-6 py-3 text-sm font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] transition-colors"
            >
              Explore FHG &amp; 74 Studio
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive 4-Step Walkthrough */}
      <HowItWorksSection embedded={false} />

      {/* 30-Day Execution Rhythm */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <SectionHeading
              kicker="First 30 Days"
              title="From Starting Out to Consistent Execution"
              subtitle="Progress mirrors Chapter 8–9 of the Student Digital Starter Pack: steady weekly building blocks that respect real-life student and work schedules."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {WEEKLY_TIMELINE.map((item) => (
                <Card key={item.week} padding="md" className="space-y-3">
                  <span className="font-mono text-xs font-medium text-[var(--accent-gold)]">
                    {item.week}
                  </span>
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.detail}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Readiness Checklist */}
      <RevealSection>
        <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card padding="lg" className="space-y-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[var(--status-success-text)]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Who This Is Built For</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  Ready for Disciplined Growth
                </h2>
                <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                  {READINESS_FOR.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[var(--accent-gold)] font-bold" aria-hidden="true">
                        ·
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card padding="lg" className="space-y-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Clear Boundaries</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  What Is Never Promised
                </h2>
                <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                  {NOT_PROMISED.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[var(--text-muted)] font-bold" aria-hidden="true">
                        ·
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* Orientation Application Form */}
      <section id="orientation-apply">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span>Orientation Request</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
              Apply for Mentorship &amp; Orientation
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Share your current skills, interests (Digital Skills, 74 Studio collaboration, or NeoLife
              business opportunity), and questions. John Peter Pelumi reviews every message directly.
            </p>
          </div>

          <EnquiryForm
            defaultCategory="Mentorship & guidance"
            eventOverride="how_it_works_orientation"
          />
        </div>
      </section>
    </>
  );
}
