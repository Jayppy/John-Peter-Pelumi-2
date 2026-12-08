import React, { useMemo, useState } from 'react';
import { ArrowRight, Download, FileText, Lock, Mail, Search, Sparkles, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GatedUnlockCard } from '../../components/GatedUnlockCard';
import { SeoHead } from '../../components/SeoHead';
import { ASSET_IMAGES } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { downloadAuthorizedResource, requestEbookEmailDelivery } from '../../services/apiClient';

const RESOURCE_CATEGORIES = [
  'All',
  'Freelancing & Digital Skills',
  'AI Tools & Technology',
  'Entrepreneurship',
  'Network Marketing & Business Development',
  'Leadership & Personal Development',
  'Student Opportunities & Career Development',
] as const;

export function ResourcesPage() {
  const { resources, contentAccess, settings } = useSiteData();
  const { isAdmin } = useAuth();
  const { trackEvent } = useConsentAnalytics();
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Separate newsletter state for the dedicated newsletter box
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterName, setNewsletterName] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterMessage, setNewsletterMessage] = useState<string | null>(null);

  const isUnlocked = contentAccess.unlocked || isAdmin;

  const filtered = useMemo(() => {
    return resources.filter((r) => {
      const catOk = selectedCat === 'All' || r.category === selectedCat;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [resources, selectedCat, searchQuery]);

  const handleDownload = async (resourceId: string, fileName?: string, hasFile?: boolean) => {
    setDownloadError(null);
    if (!hasFile) {
      setDownloadError('Downloadable file has not been uploaded for this resource yet.');
      return;
    }
    setDownloadingId(resourceId);
    try {
      await downloadAuthorizedResource(resourceId, fileName || 'resource.pdf', isAdmin);
      trackEvent('resource_download', '/resources', resourceId);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Your access session may have expired. Please unlock again.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMessage(null);
    if (!newsletterEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      setNewsletterMessage('Please enter a valid email address.');
      return;
    }

    setNewsletterSubmitting(true);
    try {
      await requestEbookEmailDelivery({
        name: newsletterName.trim() || 'Newsletter Subscriber',
        email: newsletterEmail.trim(),
        newsletterConsent: true,
        campaign: 'resources_hub_newsletter',
      });
      setNewsletterMessage('Thank you for subscribing to John Peter Pelumi’s knowledge updates.');
      setNewsletterEmail('');
      setNewsletterName('');
    } catch (err) {
      setNewsletterMessage(err instanceof Error ? err.message : 'Subscription error.');
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        path="/resources"
        title="Resources Library & Knowledge Hub"
        description="Curated practical guides, checklists, templates, and downloadable workbooks across AI tools, freelancing, entrepreneurship, and leadership."
        image={ASSET_IMAGES.insightsCover}
      />

      {/* Editorial Hero */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Knowledge &amp; Resource Platform</span>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-[var(--text-primary)] text-balance">
              Resources Library
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              Explore practical guides, frameworks, and templates designed to help students, aspiring freelancers, and young entrepreneurs build sustainable digital skills and leadership capacity.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
              {isUnlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--status-success-text)] font-medium">
                  <Unlock className="w-4 h-4" />
                  <span>
                    Full Access Active
                    {contentAccess.expiresAtMs
                      ? ` until ${new Date(contentAccess.expiresAtMs).toLocaleDateString()}`
                      : ''}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                  <Lock className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>Email unlock grants {settings.unlockDurationDays || 30}-day access to all gated downloads &amp; articles</span>
                </span>
              )}
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:underline underline-offset-4"
              >
                <span>Browse Editorial Blog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
              <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                Featured Starter Guide
              </p>
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Student Digital Starter Pack
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                The foundational 6-page guide covering AI tools, 5-part prompting, top digital skills, and a 30-day action plan.
              </p>
              <Link
                to="/resources/ebook"
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
              >
                <span>Access Free eBook</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation & Search Bar */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 sticky top-16 z-20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {RESOURCE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCat === cat
                    ? 'bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search resources by title or topic..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        {!isUnlocked && (
          <GatedUnlockCard title="Unlock All Gated Resources &amp; Editorial Articles" />
        )}

        {downloadError && (
          <div className="border border-[var(--status-error-border)] bg-[var(--status-error-bg)] p-4 text-xs text-[var(--status-error-text)]">
            {downloadError}
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span className="font-medium">{item.category}</span>
                    {item.fileSizeLabel && <span className="font-mono">{item.fileSizeLabel}</span>}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.fileName || 'Guide Document'}</span>
                  </span>
                  {(!item.isGated || isUnlocked) ? (
                    <button
                      type="button"
                      disabled={downloadingId === item.id}
                      onClick={() => handleDownload(item.id, item.fileName, Boolean(item.sealedFileUrl))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingId === item.id ? 'Downloading...' : 'Download'}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-gold)] whitespace-nowrap shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Email Locked</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center space-y-3 max-w-xl mx-auto">
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              No Resources Match Your Filter
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Try selecting a different category or clearing your search term to explore all published resources.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Separated Newsletter Section */}
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-12 max-w-4xl mx-auto space-y-6">
          <div className="space-y-2 text-center max-w-xl mx-auto">
            <div className="inline-flex items-center gap-2 text-xs text-[var(--accent-gold)] font-medium">
              <Mail className="w-4 h-4" />
              <span>Independent Knowledge Dispatch</span>
            </div>
            <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
              Subscribe to the JPP Knowledge Dispatch
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Receive occasional essays on digital skills, disciplined freelancing, and leadership. We never bundle newsletter opt-ins with resource downloads.
            </p>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="max-w-md mx-auto space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newsletterName}
                onChange={(e) => setNewsletterName(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full px-3.5 py-2.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={newsletterSubmitting}
              className="w-full py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {newsletterSubmitting ? 'Subscribing...' : 'Subscribe to Newsletter'}
            </button>
            {newsletterMessage && (
              <p className="text-xs text-center font-medium text-[var(--status-success-text)] pt-1">
                {newsletterMessage}
              </p>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
