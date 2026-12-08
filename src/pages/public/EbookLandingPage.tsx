import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  Lock,
  Mail,
  MessageCircle,
} from 'lucide-react';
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
import { buildWhatsAppUrl, getStoredUtmParams } from '../../services/urlUtils';

interface ThankYouState {
  firstName: string;
  email: string;
  mode: 'sent' | 'pdf_unavailable' | 'email_provider_pending' | 'failed' | 'backend_unavailable';
  detail: string;
  leadId?: string;
  downloadPath?: string;
}

const FAQ_ITEMS = [
  {
    q: 'Is the Student Digital Starter Pack really 100% free?',
    a: 'Yes. The guide is completely free—no credit card, hidden upsell wall, or account registration is required.',
  },
  {
    q: 'Do I need coding experience or an expensive laptop to start?',
    a: 'No. The guide focuses on practical AI tools, prompting frameworks, and digital skills beginners can practice in 45 minutes a day, many right from a smartphone or basic laptop.',
  },
  {
    q: 'How do I receive the PDF after submitting the form?',
    a: 'Once your PDF storage is active, you get an immediate download button right on the confirmation screen plus a private 30-day backup link sent straight to your email inbox.',
  },
  {
    q: 'How does the "Download via WhatsApp" option work?',
    a: 'If you prefer WhatsApp over email, tapping "Download via WhatsApp" opens a pre-filled chat directly with John Peter Pelumi so you can request the guide straight in WhatsApp.',
  },
] as const;

export function EbookLandingPage() {
  const { ebook, settings } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thankYouState, setThankYouState] = useState<ThankYouState | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [whatsappNotice, setWhatsappNotice] = useState(false);

  const formCardRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    trackEvent('ebook_landing_view', '/resources/ebook', ebook.id);
  }, [trackEvent, ebook.id]);

  const bookTitle = ebook.title || 'Student Digital Starter Pack';
  const whatsappMessage = `Hello John Peter Pelumi, I'm on your website and would like to get the free "${bookTitle}" PDF guide directly on WhatsApp.`;
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber || '', whatsappMessage);

  const focusClaimForm = () => {
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 350);
  };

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
        downloadPath: emailRes.downloadPath,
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

  if (thankYouState) {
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

        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 sm:p-10 space-y-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-royal)]">
              {thankYouState.downloadPath || thankYouState.mode === 'sent' ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--status-success-text)]" />
              ) : thankYouState.mode === 'backend_unavailable' || thankYouState.mode === 'failed' ? (
                <AlertCircle className="w-4 h-4 text-[var(--status-warning-text)]" />
              ) : (
                <Info className="w-4 h-4" />
              )}
              <span>
                {thankYouState.mode === 'backend_unavailable'
                  ? 'Setup Pending'
                  : thankYouState.downloadPath
                  ? 'Your Free Copy Is Ready'
                  : thankYouState.mode === 'sent'
                  ? 'Email Dispatched'
                  : 'Request Recorded'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] text-balance">
              {thankYouState.mode === 'backend_unavailable'
                ? `Sorry, ${thankYouState.firstName} — setup is still pending.`
                : thankYouState.downloadPath
                ? `Your guide is ready, ${thankYouState.firstName}.`
                : `Thank you, ${thankYouState.firstName}.`}
            </h1>

            {thankYouState.downloadPath && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  Click below to download <strong>{bookTitle}</strong> immediately to your device. Your private access link remains active for 30 days.
                </p>
                <a
                  href={thankYouState.downloadPath}
                  download={ebook.pdfFileName || 'Student_Digital_Starter_Pack.pdf'}
                  onClick={() => trackEvent('ebook_instant_download', '/resources/ebook', ebook.id)}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF Now</span>
                </a>
              </div>
            )}

            {thankYouState.mode === 'sent' && (
              <div className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  A 30-day private backup link has also been emailed to{' '}
                  <span className="font-mono text-xs sm:text-sm text-[var(--text-primary)]">
                    {thankYouState.email}
                  </span>
                  .
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Please check your inbox or spam/promotions folder if the email does not arrive within two minutes.
                </p>
              </div>
            )}

            {thankYouState.mode === 'pdf_unavailable' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  Lead Saved — PDF Storage Pending Activation
                </p>
                <p className="leading-relaxed">
                  Your details have been saved safely for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>.
                  Because the private cloud file storage for <strong>{bookTitle}</strong> is awaiting final activation by the site owner, no automated download or email has been dispatched yet.
                </p>
              </div>
            )}

            {thankYouState.mode === 'email_provider_pending' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  {thankYouState.downloadPath
                    ? 'Direct Download Active — Automated Email Pending'
                    : 'Lead Saved — Email Provider Pending Configuration'}
                </p>
                <p className="leading-relaxed">
                  Your request for <strong>{bookTitle}</strong> has been saved for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>.
                  {thankYouState.downloadPath
                    ? ' Use the "Download PDF Now" button above while email sender verification is finalized.'
                    : ` Outbound email delivery is paused pending sender configuration (${thankYouState.detail}).`}
                </p>
              </div>
            )}

            {thankYouState.mode === 'failed' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  {thankYouState.downloadPath
                    ? 'Use Direct Download Above — Email Delivery Reported an Error'
                    : 'Lead Saved — Email Delivery Could Not Complete'}
                </p>
                <p className="leading-relaxed">
                  Your request was recorded for{' '}
                  <span className="font-mono text-xs text-[var(--text-primary)]">{thankYouState.email}</span>,
                  but the email provider returned: {thankYouState.detail}
                </p>
              </div>
            )}

            {thankYouState.mode === 'backend_unavailable' && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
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

            {whatsappUrl && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Want mentorship or have questions after reading?
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Start a direct WhatsApp conversation with John Peter Pelumi.
                  </p>
                </div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', '/resources/ebook', 'thank_you_whatsapp')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold bg-[var(--accent-neolife-btn)] text-white hover:opacity-95 transition-opacity shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message on WhatsApp</span>
                </a>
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
                className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)] cursor-pointer"
              >
                Return to eBook page
              </button>
              <Link
                to="/resources"
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
              >
                Browse Resources Library
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SeoHead
        path="/resources/ebook"
        title={`${bookTitle} — Free AI & Digital Skills Guide`}
        description={
          ebook.subtitle ||
          "The Ultimate Beginner's Guide to AI, Digital Skills & Freelancing by John Peter Pelumi."
        }
        image={ebook.coverImage || ASSET_IMAGES.ebookCover}
      />

      {/* Section 1: Sales-Style Hero & Sticky Conversion Form */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Persuasive Offer & Book Preview */}
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <span className="text-[var(--accent-royal)] font-semibold">100% Free Edition</span>
                  <span aria-hidden="true">·</span>
                  <span>6-Page Action Roadmap</span>
                  <span aria-hidden="true">·</span>
                  <span>Instant PDF Access</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-[1.12] text-balance">
                  Stop Watching Endless AI Tutorials. Start Building Real Digital Skills in 30 Days.
                </h1>

                <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                  Get <strong className="text-[var(--text-primary)]">{bookTitle}</strong> free—a practical starter guide by John Peter Pelumi featuring 15 vetted AI tools, a 5-part prompting formula, top beginner skills, and a clear 4-week plan.
                </p>

                <div className="lg:hidden pt-1">
                  <button
                    type="button"
                    onClick={focusClaimForm}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
                  >
                    <span>Claim Your Free Copy</span>
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Book Cover + Key Outcomes */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
                <div className="sm:col-span-4 max-w-[180px] mx-auto sm:mx-0 border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
                  <SafeImage
                    src={ebook.coverImage || ASSET_IMAGES.ebookCover}
                    alt={`${bookTitle} cover`}
                    priority
                    className="w-full aspect-[3/4] object-cover"
                  />
                </div>
                <div className="sm:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                    <div>
                      <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {bookTitle}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Digital PDF Guide · Free Value (₦0 / $0)
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[var(--accent-neolife)]">
                      FREE
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[var(--accent-neolife)] shrink-0 mt-0.5" />
                      <span>15 practical AI tools students and beginners actually use daily</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[var(--accent-neolife)] shrink-0 mt-0.5" />
                      <span>The 5-Part Prompt Formula so AI stops giving generic answers</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[var(--accent-neolife)] shrink-0 mt-0.5" />
                      <span>A realistic 45-minute/day 30-day roadmap with zero hype</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
                <span>Written by John Peter Pelumi</span>
                <span aria-hidden="true">·</span>
                <span>No credit card required</span>
                <span aria-hidden="true">·</span>
                <span>Designed for students, beginners & solo freelancers</span>
              </div>
            </div>

            {/* Right: Sticky Lead Capture + WhatsApp Alternative */}
            <div ref={formCardRef} id="ebook-claim-form" className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-5 shadow-[var(--shadow-card)]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-royal)]">
                    <Mail className="w-4 h-4" />
                    <span>Free Instant Access</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    Where should we send your free PDF?
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Enter your details below for immediate on-screen download plus a 30-day private backup link in your inbox.
                  </p>
                </div>

                {!ebook.pdfReady && (
                  <div className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 leading-relaxed">
                    <Lock className="w-4 h-4 text-[var(--accent-royal)] shrink-0 mt-0.5" />
                    <span>
                      Notice: Private cloud file storage for the PDF is awaiting activation by the site owner. Submissions made now are saved safely without sending placeholder files.
                    </span>
                  </div>
                )}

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
                      First Name or Full Name *
                    </label>
                    <input
                      ref={nameInputRef}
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

                  <div>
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
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <span>{submitting ? 'Preparing Your Copy...' : 'Get Instant Free Access'}</span>
                    {!submitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>

                {/* Alternative WhatsApp Flow */}
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[var(--border-hairline)]" />
                  <span className="shrink mx-3 text-[11px] font-medium text-[var(--text-muted)]">
                    or request directly
                  </span>
                  <div className="flex-grow border-t border-[var(--border-hairline)]" />
                </div>

                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('whatsapp_click', '/resources/ebook', 'ebook_download_via_whatsapp')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[var(--accent-neolife-btn)] text-white hover:opacity-95 transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Download via WhatsApp</span>
                  </a>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent('whatsapp_click', '/resources/ebook', 'ebook_whatsapp_unconfigured');
                        setWhatsappNotice(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border border-[var(--accent-neolife)] text-[var(--accent-neolife)] hover:bg-[var(--accent-neolife-soft)] transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Download via WhatsApp</span>
                    </button>
                    {whatsappNotice && (
                      <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 leading-relaxed">
                        Direct WhatsApp link will open once a WhatsApp number is saved in Site Settings. Use the form above or reach out on the{' '}
                        <Link to="/contact" className="underline underline-offset-2 text-[var(--text-primary)]">
                          Contact page
                        </Link>
                        .
                      </p>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Zero spam. Your email is used strictly to deliver your copy and optional updates if checked above. View our{' '}
                  <Link to="/privacy-policy" className="underline underline-offset-2 text-[var(--text-secondary)]">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Problem vs Solution Transformation */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-royal)]">Why This Guide Exists</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Built to replace confusion with one clear starting plan
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8 space-y-4">
              <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                Where most beginners get stuck
              </p>
              <ul className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                <li>Bookmarking dozens of AI threads and YouTube videos without practicing any skill deeply</li>
                <li>Getting generic, unusable results from AI tools because prompts lack structure</li>
                <li>Trying random unverified online schemes instead of building real marketable capabilities</li>
                <li>Working completely alone without structured mentorship or daily consistency</li>
              </ul>
            </div>

            <div className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 sm:p-8 space-y-4">
              <p className="font-display text-lg font-bold text-[var(--accent-neolife)]">
                What you walk away with inside this PDF
              </p>
              <ul className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                <li>A curated shortlist of 15 proven AI tools organized by study, writing, design, and video</li>
                <li>A repeatable 5-Part Prompt Formula you can copy for clearer, faster work every day</li>
                <li>An honest breakdown of high-demand digital skills you can start practicing in 45 mins/day</li>
                <li>A week-by-week 30-day execution checklist plus orientation access if you want guidance</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Inside the Guide (Chapter Breakdown) */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[var(--accent-royal)]">Inside the 6 Pages</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                Everything packed into the {bookTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={focusClaimForm}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-royal)] hover:underline underline-offset-4 cursor-pointer shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>Get your free copy</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ebook.topics.map((topic, index) => (
              <div
                key={topic}
                className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 flex items-start gap-4"
              >
                <span className="font-mono tabular-nums text-sm font-semibold text-[var(--accent-royal)] shrink-0 pt-0.5">
                  {String(index + 1).padStart(2, '0')}.
                </span>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{topic}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: About the Author */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="md:col-span-4 max-w-[280px] mx-auto md:mx-0 border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
              <SafeImage
                src={settings.portraitUrl || ASSET_IMAGES.studioPortrait}
                alt={settings.portraitAlt || 'John Peter Pelumi studio portrait'}
                className="w-full aspect-[4/5] object-cover object-top"
              />
            </div>

            <div className="md:col-span-8 space-y-4">
              <p className="text-xs font-semibold text-[var(--accent-royal)]">About the Author</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                Why John Peter Pelumi wrote this starter pack
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                Before building 74 Studio and delivering hundreds of freelance projects, I spent three years trying to figure out online work alone—making costly mistakes and drowning in scattered tutorials. I put together this concise guide so students and beginners can start with structured AI tools, real digital skills, and practical daily habits instead of hype.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={focusClaimForm}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
                >
                  <span>Claim Free PDF Copy</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/my-journey"
                  className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
                >
                  Read full story
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: FAQ & Final Conversion Band */}
      <section className="bg-[var(--bg-canvas)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-royal)]">Common Questions</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Quick answers before you download
            </h2>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#0F172A] text-white border-t border-slate-800">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Ready to start your 30-day digital skill roadmap?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Grab your free copy of the {bookTitle} now via instant PDF download or start a WhatsApp chat directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={focusClaimForm}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors cursor-pointer"
              >
                <span>Get Free PDF Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', '/resources/ebook', 'bottom_band_whatsapp')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[var(--accent-neolife-btn)] text-white hover:opacity-95 transition-opacity"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
