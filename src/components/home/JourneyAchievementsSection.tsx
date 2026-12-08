import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VERIFIED_ACHIEVEMENTS } from '../../config/defaults';
import { RevealSection } from '../RevealSection';
import { Card } from '../ui/Card';
import { SectionHeading } from '../ui/SectionHeading';

export function JourneyAchievementsSection() {
  return (
    <>
      {/* Chronological Story & Personal Growth */}
      <RevealSection>
        <section id="my-journey" className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <SectionHeading
              kicker="03. My Journey"
              title="From Early Setbacks to Structured Growth"
              subtitle="A candid look at three years of solo freelancing trial, setbacks, discovering Faith Heroic Generation (FHG), and steady personal development."
              actions={
                <Link
                  to="/my-journey"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent-gold)] whitespace-nowrap"
                >
                  <span>Read Full Journey</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-t border-[var(--border-hairline)] pt-5 space-y-2.5">
                <span className="text-xs font-mono text-[var(--text-muted)]">Years 1–3</span>
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  Solo Freelancing &amp; Financial Setbacks
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Spent roughly three years trying to build an online freelancing career largely on his
                  own—investing in courses and exploring different paths without achieving the results he
                  hoped for, while facing financial setbacks in cryptocurrency and other ventures.
                </p>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-5 space-y-2.5">
                <span className="text-xs font-mono text-[var(--text-muted)]">Turning Point</span>
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  Introduced to Faith Heroic Generation (FHG)
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  A colleague introduced him to an opportunity connected to Faith Heroic Generation (FHG).
                  Initially sceptical, he chose to explore it, and working within FHG’s structured system
                  strengthened his confidence, communication, business understanding, and leadership.
                </p>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-5 space-y-2.5">
                <span className="text-xs font-mono text-[var(--text-muted)]">Personal Growth</span>
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  From Shyness to Guiding Others
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Naturally shy and once uncomfortable initiating conversations, John gradually became
                  more confident speaking with and guiding people, deepened his grasp of entrepreneurship,
                  and continues learning every day.
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border-hairline)] pt-4">
              Context note: John Peter Pelumi is a participant and mentor who benefited from the training
              structure at Faith Heroic Generation (FHG); he is not the founder of FHG and did not invent
              either business pathway.
            </p>
          </div>
        </section>
      </RevealSection>

      {/* Restrained, Verified Achievements & Experience */}
      <RevealSection>
        <section id="achievements" className="border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <SectionHeading
              kicker="04. Experience &amp; Contributions"
              title="Practical Work &amp; Milestones"
              subtitle="Grounded accomplishments reflected through hands-on freelancing, running 74 Studio, and supporting emerging entrepreneurs."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {VERIFIED_ACHIEVEMENTS.map((item, idx) => (
                <Card key={item} padding="md" className="space-y-2">
                  <span className="text-xs font-mono tabular-nums text-[var(--accent-gold)]">
                    0{idx + 1}
                  </span>
                  <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                    {item}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>
    </>
  );
}
