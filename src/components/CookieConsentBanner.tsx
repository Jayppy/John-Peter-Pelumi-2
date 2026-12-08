import { Link } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../contexts/LanguageContext';

export function CookieConsentBanner() {
  const { showBanner, acceptAnalytics, acceptEssentialOnly } = useConsentAnalytics();
  const { t } = useLanguage();

  if (!showBanner) return null;

  return (
    <div
      role="dialog"
      aria-label={t('cookie.title')}
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] p-5 shadow-md"
    >
      <h3 className="font-display text-lg font-semibold mb-1.5">{t('cookie.title')}</h3>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
        {t('cookie.description')}{' '}
        <Link to="/cookie-policy" className="underline underline-offset-2 text-[var(--text-primary)]">
          Cookie Policy
        </Link>
        .
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={acceptAnalytics}
          className="px-4 py-2 text-xs font-semibold bg-[var(--cta-bg)] text-[var(--cta-fg)] hover:bg-[var(--cta-bg-hover)] transition-colors whitespace-nowrap cursor-pointer"
        >
          {t('cookie.acceptAll')}
        </button>
        <button
          type="button"
          onClick={acceptEssentialOnly}
          className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors whitespace-nowrap"
        >
          {t('cookie.essentialOnly')}
        </button>
      </div>
    </div>
  );
}
