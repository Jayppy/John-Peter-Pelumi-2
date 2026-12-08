import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../contexts/LanguageContext';
import { sendEnquiryNotification } from '../services/apiClient';
import { submitPublicEnquiry } from '../services/firestoreService';

export const ENQUIRY_CATEGORIES = [
  'Freelancing and digital skills',
  'Mentorship',
  'NeoLife products',
  'Business opportunity',
  'Creative work',
  'General enquiry',
] as const;

interface EnquiryFormProps {
  defaultCategory?: string;
  eventOverride?: string;
  compact?: boolean;
}

export function EnquiryForm({
  defaultCategory = 'General enquiry',
  eventOverride,
  compact = false,
}: EnquiryFormProps) {
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();
  const location = useLocation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCategory) {
      setCategory(defaultCategory);
    }
  }, [defaultCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedInfo(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('validation.email'));
      return;
    }
    if (message.trim().length < 5) {
      setError(t('validation.messageShort'));
      return;
    }

    setSubmitting(true);
    try {
      const serverCheck = await sendEnquiryNotification({
        fullName: fullName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        category,
        message: message.trim(),
        honeypot,
      });

      await submitPublicEnquiry({
        fullName: fullName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        category,
        message: message.trim(),
        sourcePage: location.pathname,
      });

      trackEvent(eventOverride || 'contact_submit', location.pathname, category);

      setSubmittedInfo(
        serverCheck.emailStatus === 'sent'
          ? 'Your enquiry has been saved and forwarded to John Peter Pelumi.'
          : 'Your enquiry has been saved in the platform inbox for John Peter Pelumi to review (outbound email notification is pending owner SMTP/Resend setup).'
      );
      setFullName('');
      setEmail('');
      setWhatsapp('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedInfo) {
    return (
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 text-[var(--accent-neolife)] text-sm font-medium">
          <CheckCircle2 className="w-5 h-5" />
          <span>Enquiry Received</span>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{submittedInfo}</p>
        <button
          type="button"
          onClick={() => setSubmittedInfo(null)}
          className="text-xs underline underline-offset-2 text-[var(--text-primary)]"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`border border-[var(--border-hairline)] bg-[var(--bg-elevated)] ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } space-y-4`}
    >
      <input
        type="text"
        name="company_ref"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enq-name" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
            Full Name *
          </label>
          <input
            id="enq-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="enq-email" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
            Email Address *
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enq-wa" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
            WhatsApp Number (Optional)
          </label>
          <input
            id="enq-wa"
            type="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+234..."
            className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label htmlFor="enq-cat" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
            Enquiry Category *
          </label>
          <select
            id="enq-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          >
            {ENQUIRY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="enq-msg" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
          Message *
        </label>
        <textarea
          id="enq-msg"
          rows={compact ? 3 : 5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can John Peter Pelumi assist you?"
          className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="px-6 py-2.5 text-sm font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? 'Submitting...' : t('contact.submit')}
      </button>
    </form>
  );
}
