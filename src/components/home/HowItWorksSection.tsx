import { useState } from 'react';
import { ArrowRight, BookOpen, CheckSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RevealSection } from '../RevealSection';
import { ActionLink } from '../ui/Button';
import { Card } from '../ui/Card';
import { SectionHeading } from '../ui/SectionHeading';

type TrackKey = 'digital' | 'enterprise';

interface TrackStep {
  step: string;
  phase: string;
  title: string;
  summary: string;
  outcome: string;
}

const TRACK_DETAILS: Record<
  TrackKey,
  {
    label: string;
    subtitle: string;
    steps: TrackStep[];
  }
> = {
  digital: {
    label: 'Digital Skills & 74 Studio',
    subtitle:
      'For students, beginners, and emerging freelancers who want structured AI workflows, visual creation, and honest client readiness.',
    steps: [
      {
        step: '01',
        phase: 'Clarity & Focus',
        title: 'Pick One Practical Digital Skill',
        summary:
          'Avoid jumping between ten tools at once. Choose one core area—visual design, short-form editing, copywriting, AI-assisted content, or virtual assistance—and review the Student Digital Starter Pack.',
        outcome: 'Clear 30-day learning focus',
      },
      {
        step: '02',
        phase: 'Orientation',
        title: 'Join Free Guidance & Setup',
        summary:
          'Download the free 6-page AI starter guide or send a brief mentorship enquiry so you receive realistic expectations, recommended beginner tools, and daily habit structure.',
        outcome: 'Practical toolkit & honest roadmap',
      },
      {
        step: '03',
        phase: 'Daily Practice',
        title: 'Build 45 Minutes Every Day',
        summary:
          'Turn theory into sample work—using structured prompts, real creative briefs, and lessons learned inside 74 Studio client production.',
        outcome: 'Demonstrable portfolio pieces',
      },
      {
        step: '04',
        phase: 'Service & Growth',
        title: 'Serve Clients Responsibly',
        summary:
          'Package your skills clearly, communicate reliably, and grow through repeat referrals and studio collaboration rather than overnight promises.',
        outcome: 'Dependable freelance execution',
      },
    ],
  },
  enterprise: {
    label: 'NeoLife & FHG Mentorship',
    subtitle:
      'For goal-driven individuals exploring ethical product distribution, customer service, leadership habits, and Faith Heroic Generation (FHG) community training.',
    steps: [
      {
        step: '01',
        phase: 'Discovery',
        title: 'Understand the Real Model',
        summary:
          'Review how independent NeoLife product education works alongside FHG leadership mentorship—understanding both responsibilities and transparent expectations before committing.',
        outcome: 'Informed decision with zero hype',
      },
      {
        step: '02',
        phase: 'Orientation Call',
        title: 'Ask Questions Directly',
        summary:
          'Submit an orientation enquiry to speak with John Peter Pelumi directly about training structure, time expectations, and product focus.',
        outcome: 'Direct answers before getting started',
      },
      {
        step: '03',
        phase: 'Skill & Product Mastery',
        title: 'Learn Communication & Customer Care',
        summary:
          'Participate in structured community training to overcome shyness, learn responsible product knowledge, and serve retail customers with integrity.',
        outcome: 'Stronger confidence & people skills',
      },
      {
        step: '04',
        phase: 'Team Leadership',
        title: 'Mentor Others Forward',
        summary:
          'Build consistent daily discipline, guide newer team members responsibly, and contribute to a community focused on long-term leadership growth.',
        outcome: 'Accountable leadership habits',
      },
    ],
  },
};

export function HowItWorksSection({ embedded = true }: { embedded?: boolean }) {
  const [activeTrack, setActiveTrack] = useState<TrackKey>('digital');
  const current = TRACK_DETAILS[activeTrack];

  const content = (
    <section
      id="how-it-works-section"
      className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/45"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            kicker="03. Step-By-Step Process"
            title="How It Works"
            subtitle={current.subtitle}
          />

          {/* Clean Hairline Track Switcher */}
          <div
            role="tablist"
            aria-label="Choose mentorship track"
            className="inline-flex border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1 self-start lg:self-auto"
          >
            {(['digital', 'enterprise'] as const).map((key) => {
              const isSelected = activeTrack === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTrack(key)}
                  className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-royal)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {TRACK_DETAILS[key].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {current.steps.map((item) => (
            <Card key={item.step} padding="lg" interactive className="flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[var(--accent-gold)]">
                    {item.step}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-medium">
                    {item.phase}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.summary}
                </p>
              </div>
              <p className="pt-3 border-t border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-2">
                <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                <span>{item.outcome}</span>
              </p>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-4">
            <ActionLink to="/contact?topic=Mentorship%20Orientation" variant="primary" size="md">
              <span>Apply for Mentorship Orientation</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </ActionLink>
            <ActionLink to="/resources/ebook" variant="secondary" size="md">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Get Free AI Starter Pack</span>
            </ActionLink>
          </div>
          {embedded && (
            <Link
              to="/how-it-works"
              className="text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold)] transition-colors whitespace-nowrap"
            >
              View Full Step-by-Step Guide &amp; FAQ
            </Link>
          )}
        </div>
      </div>
    </section>
  );

  return embedded ? <RevealSection>{content}</RevealSection> : content;
}
