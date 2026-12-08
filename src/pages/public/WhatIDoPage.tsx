import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EnquiryForm } from '../../components/EnquiryForm';
import { RevealSection } from '../../components/RevealSection';
import { SeoHead } from '../../components/SeoHead';
import { useSiteData } from '../../contexts/SiteDataContext';

export function WhatIDoPage() {
  const { pages } = useSiteData();
  const page = pages['what-i-do'];

  return (
    <>
      <SeoHead
        path="/what-i-do"
        title={page?.seoTitle || 'What I Do'}
        description={
          page?.seoDescription ||
          'Two complementary pathways: Freelancing & Digital Skills education and NeoLife Network Marketing & Business Development.'
        }
      />

      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-4">
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Service &amp; Development Pathways
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            {page?.title || 'What I Do'}
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            {page?.subtitle ||
              'Two complementary pathways designed to help people build practical capabilities, understand business fundamentals, and grow with clear expectations.'}
          </p>
        </div>
      </section>

      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Pathway A */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-mono text-[var(--text-muted)]">Pathway 01</span>
              <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                Freelancing &amp; Digital Skills
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {page?.sections?.freelancingIntro}
              </p>
            </div>

            <div className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <p className="font-medium text-[var(--text-primary)]">Focus areas include:</p>
              <ul className="space-y-2">
                <li>· Discovering practical digital skills aligned with your strengths</li>
                <li>· Understanding how the modern digital economy operates</li>
                <li>· Learning how to develop useful, demonstrable abilities</li>
                <li>· Packaging and presenting services clearly to prospective clients</li>
                <li>· Exploring both online and local offline work opportunities</li>
                <li>· Building disciplined freelancing habits without false job guarantees</li>
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/resources/ebook"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90"
              >
                <span>Get Free AI Starter Pack</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#pathway-enquiry"
                className="px-5 py-2.5 text-sm font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
              >
                Enquire About Mentorship
              </a>
            </div>
          </div>

          {/* Pathway B */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 sm:p-9 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-mono text-[var(--accent-neolife)]">Pathway 02</span>
              <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                Network Marketing &amp; Business Development
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {page?.sections?.networkMarketingIntro}
              </p>
            </div>

            <div className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <p className="font-medium text-[var(--text-primary)]">How customers and partners are served separately:</p>
              <ul className="space-y-2">
                <li>· Product knowledge and everyday wellness discovery for retail customers</li>
                <li>· Honest relationship-building and responsive customer follow-up</li>
                <li>· Structured business education and onboarding for prospective partners</li>
                <li>· Collaborative team development and accountability</li>
                <li>· Personal leadership growth rooted in integrity</li>
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[var(--accent-neolife)] text-white hover:opacity-90"
              >
                <span>Discover NeoLife Products</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/business-opportunity"
                className="px-5 py-2.5 text-sm font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
              >
                Explore Business Opportunity
              </Link>
            </div>
          </div>
        </div>
      </section>

      <RevealSection>
        <section id="pathway-enquiry">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Enquire
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
                Ask About Learning or Mentorship
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Share where you are starting from and what you hope to learn. Neither pathway guarantees employment or income; both require consistent effort.
              </p>
            </div>
            <EnquiryForm defaultCategory="Freelancing and digital skills" />
          </div>
        </section>
      </RevealSection>
    </>
  );
}
