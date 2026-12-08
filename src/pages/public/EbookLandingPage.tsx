import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Lock, Mail } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { ASSET_IMAGES } from '../../config/defaults';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  BackendConfigurationError,
  type EbookDeliveryStage,
  requestEbookEmailDelivery,
} from '../../services/apiClient';
import { getStoredUtmParams } from '../../services/urlUtils';

interface ThankYouState {
  firstName: string;
  email: string;
  mode: 'sent' | 'pdf_unavailable' | 'email_provider_pending' | 'failed' | 'backend_unavailable';
  detail: string;
  leadId?: string;
}

export function EbookLandingPage() {
  const { ebook } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thankYouState, setThankYouState] = useState<ThankYouState | null>(null);

  useEffect(() => {
    trackEvent('ebook_landing_view', '/resources/ebook', ebook.id);
  }, [trackEvent, ebook.id]);

  const mapStageToMode = (
    status: 'sent' | 'unconfigured' | 'failed',
    stage?: EbookDeliveryStage
  ): ThankYouState['mode'] => {
    if (status === 'sent' || stage === 'email_delivered') return 'sent';
    if (stage === 'pdf_unavailable') return 'pdf_unavailable';
    if (stage === 'email_provider_pending' || status === 'unconfigured') return 'email_provider_pending';
    return 'failed';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('validation.email'));
      return;
    }

    setSubmitting(true);
    try {
      const utm = getStoredUtmParams();
      const emailRes = await requestEbookEmailDelivery({
        name: name.trim(),
        email: email.trim(),
        newsletterConsent,
        campaign: utm.utmCampaign || 'ebook_landing',
        utmSource: utm.utmSource,
        utmMedium: utm.utmMedium,
        utmCampaign: utm.utmCampaign,
        honeypot,
      });

      if (emailRes.leadSaved !== false) {
        trackEvent('ebook_submit', '/resources/ebook', ebook.id);
      }
      if (emailRes.status === 'sent') {
        trackEvent('ebook_delivered', '/resources/ebook', ebook.id);
      }

      setThankYouState({
        firstName: name.trim().split(/\s+/)[0],
        email: email.trim(),
        mode: mapStageToMode(emailRes.status, emailRes.deliveryStage),
        detail: emailRes.detail,
        leadId: emailRes.leadId,
      });
    } catch (err) {
      if (err instanceof BackendConfigurationError) {
        setThankYouState({
          firstName: name.trim().split(/\s+/)[0],
          email: email.trim(),
          mode: 'backend_unavailable',
          detail: err.message,
        });
      } else {
        setError(err instanceof Error ? err.message : 'Unable to process your request right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const bookTitle = ebook.title || 'Student Digital Starter Pack';

  return (
    <>
      <SeoHead
        path="/resources/ebook"
        title={bookTitle}
        description={
          ebook.subtitle ||
          "The Ultimate Beginner's Guide to AI, Digital Skills & Freelancing by John Peter Pelumi."
        }
        image={ebook.coverImage || ASSET_IMAGES.ebookCover}
      />

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        {thankYouState ? (
          <div className="max-w-2xl mx-auto border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 sm:p-10 space-y-6">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
              {thankYouState.mode === 'sent' ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--status-success-text)]" />
              ) : thankYouState.mode === 'backend_unavailable' || thankYouState.mode === 'failed' ? (
                <AlertCircle className="w-4 h-4 text-[var(--status-warning-text)]" />
              ) : (
                <Info className="w-4 h-4" />
              )}
              <span>
                {thankYouState.mode === 'backend_unavailable'
                  ? 'Configuration Pending'
                  : thankYouState.mode === 'sent'
                  ? 'Email Dispatched'
                  : 'Request Recorded'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] text-balance">
              {thankYouState.mode === 'backend_unavailable'
                ? `Sorry, ${thankYouState.firstName} — setup is still pending.`
                : `Thank you, ${thankYouState.firstName}.`}
            </h1>

            {thankYouState.mode === 'sent' && (
              <div className="space-y-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                <p>
                  Your copy of <strong>{bookTitle}</strong> has been emailed to{' '}
                  <span className="font-mono text-xs sm:text-sm text-[var(--text-primary)]">
                    {thankYouState.email}
                  </span>{' '}
                  with a private 30-day download link.
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Please check your inbox or spam folder if it does not appear within two minutes.
                </p>
              </div>
            )}

            {thankYouState.mode === 'pdf_unavailable' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-[var(--text-primary)]">
                  Lead Saved — PDF Storage Pending Activation
                </p>
                <p className="leading-relaxed">
                  Your details have been saved safely for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>.
                  Because the private cloud file storage for <strong>{bookTitle}</strong> is awaiting final activation by the site owner, no automated email has been sent yet.
                </p>
              </div>
            )}

            {thankYouState.mode === 'email_provider_pending' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-[var(--text-primary)]">
                  Lead Saved — Email Provider Pending Configuration
                </p>
                <p className="leading-relaxed">
                  Your request for <strong>{bookTitle}</strong> has been recorded for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>.
                  Outbound email delivery is currently paused pending sender verification ({thankYouState.detail}).
                </p>
              </div>
            )}

            {thankYouState.mode === 'failed' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-[var(--text-primary)]">
                  Lead Saved — Delivery Attempt Could Not Complete
                </p>
                <p className="leading-relaxed">
                  Your request was recorded for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>,
                  but the email provider returned an error: {thankYouState.detail}
                </p>
              </div>
            )}

            {thankYouState.mode === 'backend_unavailable' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-[var(--text-primary)]">
                  Lead Database Pending Configuration — Submission Was Not Saved
                </p>
                <p className="leading-relaxed">
                  Server-side lead storage is currently unavailable while Firebase Admin permissions are being finalized, so your details for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span> were{' '}
                  <strong>not</strong> stored and no email was queued.
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  You can reach John Peter Pelumi directly through the{' '}
                  <Link to="/contact" className="underline underline-offset-4 text-[var(--text-primary)]">
                    Contact page
                  </Link>{' '}
                  in the meantime.
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-6 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  setThankYouState(null);
                  setName('');
                  setEmail('');
                  setNewsletterConsent(false);
                }}
                className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)]"
              >
                Return to eBook overview
              </button>
              <Link
                to="/resources"
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
              >
                Browse Resources Library
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Book Presentation & Verified Contents */}
            <div className="lg:col-span-6 space-y-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="text-[var(--accent-gold)] font-medium">Version 1.0</span>
                  <span aria-hidden="true">·</span>
                  <span>Free Edition</span>
                  <span aria-hidden="true">·</span>
                  <span>6-Page PDF Guide</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)] text-balance">
                  {bookTitle}
                </h1>

                {ebook.subtitle && (
                  <p className="text-lg font-medium text-[var(--text-primary)] leading-snug">
                    {ebook.subtitle}
                  </p>
                )}

                <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                  {ebook.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start border-y border-[var(--border-hairline)] py-6">
                <div className="sm:col-span-5 max-w-[220px] border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-surface)]">
                  <SafeImage
                    src={ebook.coverImage || ASSET_IMAGES.ebookCover}
                    alt={`${bookTitle} cover`}
                    className="w-full aspect-[3/4] object-cover"
                  />
                </div>
                <div className="sm:col-span-7 space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                    Edition Specifications
                  </p>
                  <dl className="space-y-2">
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-1.5">
                      <dt className="text-[var(--text-muted)] shrink-0">Document</dt>
                      <dd className="font-mono text-right break-all text-[var(--text-primary)]">
                        {ebook.pdfFileName || 'Student_Digital_Starter_Pack_2026.pdf'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-1.5">
                      <dt className="text-[var(--text-muted)] shrink-0">Length</dt>
                      <dd className="font-mono tabular-nums text-right text-[var(--text-primary)]">6 pages</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-1.5">
                      <dt className="text-[var(--text-muted)] shrink-0">Author</dt>
                      <dd className="text-right text-[var(--text-primary)]">John Peter Pelumi</dd>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-[var(--text-muted)] shrink-0">Delivery</dt>
                      <dd className="text-right text-[var(--text-primary)]">
                        {ebook.pdfReady ? 'Private 30-day email link' : 'Pending secure storage setup'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  Inside the Guide
                </h2>
                <ol className="space-y-3 text-sm text-[var(--text-secondary)]">
                  {ebook.topics.map((topic, index) => (
                    <li
                      key={topic}
                      className="flex items-start gap-3 pb-3 border-b border-[var(--border-hairline)] last:border-none last:pb-0"
                    >
                      <span className="font-mono text-xs tabular-nums text-[var(--accent-gold)] pt-0.5 shrink-0">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-relaxed">{topic}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-muted)] space-y-1.5">
                <p className="font-medium text-[var(--text-primary)]">Who This Pack Is Written For</p>
                <p>
                  University students · Beginners · Solo freelancers seeking mentorship · Young entrepreneurs exploring practical AI workflows
                </p>
              </div>
            </div>

            {/* Right: Lead Capture Form */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-9 space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs text-[var(--accent-gold)] font-medium">
                    <Mail className="w-4 h-4" />
                    <span>Protected Email Delivery</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    Request Your Copy
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Enter your name and email address to receive the {bookTitle}. No account creation is required.
                  </p>
                  {!ebook.pdfReady && (
                    <div className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 leading-relaxed">
                      <Lock className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" />
                      <span>
                        Notice: Private cloud file storage for the PDF is still awaiting activation by the site owner. Submissions made now are handled truthfully without sending placeholder files.
                      </span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <input
                    type="text"
                    name="fax_field"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div>
                    <label htmlFor="ebook-name" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
                      Full Name *
                    </label>
                    <input
                      id="ebook-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ebook-email" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
                      Email Address *
                    </label>
                    <input
                      id="ebook-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                    />
                  </div>

                  <div className="pt-1">
                    <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer leading-relaxed">
                      <input
                        type="checkbox"
                        checked={newsletterConsent}
                        onChange={(e) => setNewsletterConsent(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>{t('ebook.newsletterLabel')}</span>
                    </label>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="text-xs px-3 py-2 border border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error-text)]"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full px-6 py-3 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Processing Request...' : t('ebook.submit')}
                  </button>

                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                    Your email is used solely to deliver the guide and, only if checked above, send optional updates. View our{' '}
                    <Link to="/privacy-policy" className="underline underline-offset-2 text-[var(--text-secondary)]">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </form>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
