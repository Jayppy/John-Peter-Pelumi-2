import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { unlockGatedContent } from '../services/apiClient';
import { submitPublicLead } from '../services/firestoreService';
import { getStoredUtmParams } from '../services/urlUtils';

interface GatedUnlockCardProps {
  title?: string;
  onUnlocked?: () => void;
}

export function GatedUnlockCard({ title, onUnlocked }: GatedUnlockCardProps) {
  const { settings, refreshAccessStatus } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();
  const location = useLocation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const durationDays = settings.unlockDurationDays || 30;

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
      await unlockGatedContent({
        name: name.trim(),
        email: email.trim(),
        durationDays,
        newsletterConsent,
        honeypot,
      });

      const utm = getStoredUtmParams();
      await submitPublicLead({
        name: name.trim(),
        email: email.trim(),
        source: 'resource_unlock',
        interestCategory: 'resources_and_insights',
        utmSource: utm.utmSource,
        utmMedium: utm.utmMedium,
        utmCampaign: utm.utmCampaign,
        newsletterConsent,
        consentTimestamp: newsletterConsent ? new Date().toISOString() : '',
        deliveryStatus: 'not_applicable',
      });

      trackEvent('resource_unlock', location.pathname);
      await refreshAccessStatus();
      onUnlocked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlock right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 max-w-xl">
      <div className="flex items-center gap-2.5 text-xs uppercase tracking-wider text-[var(--accent-gold)] mb-3">
        <Lock className="w-4 h-4" />
        <span>{durationDays}-Day Reader Access</span>
      </div>
      <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] mb-2">
        {title || t('gating.title')}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] mb-5 leading-relaxed">
        {t('gating.whyEmail')}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Honeypot anti-spam field */}
        <input
          type="text"
          name="website_url"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="unlock-name" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
              Full Name
            </label>
            <input
              id="unlock-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label htmlFor="unlock-email" className="block text-xs font-medium mb-1.5 text-[var(--text-secondary)]">
              Email Address
            </label>
            <input
              id="unlock-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={newsletterConsent}
            onChange={(e) => setNewsletterConsent(e.target.checked)}
            className="mt-0.5"
          />
          <span>{t('ebook.newsletterLabel')}</span>
        </label>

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
          {submitting ? 'Verifying Access...' : t('gating.unlockBtn')}
        </button>
      </form>
    </div>
  );
}
