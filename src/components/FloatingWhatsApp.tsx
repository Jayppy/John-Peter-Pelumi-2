import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { buildWhatsAppUrl } from '../services/urlUtils';

export function FloatingWhatsApp() {
  const { settings } = useSiteData();
  const { t } = useLanguage();
  const { trackEvent } = useConsentAnalytics();
  const location = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setVisible(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (location.pathname.startsWith('/admin')) return null;

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber || '',
    settings.whatsappMessage || 'Hello John Peter Pelumi, I visited your website and would like to connect.'
  );

  const sharedClasses = `group fixed bottom-4 right-4 z-30 inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium bg-[var(--accent-neolife)] text-white shadow-sm whitespace-nowrap shrink-0 transform transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:translate-y-0 hover:scale-[1.04] hover:shadow-md hover:opacity-95 active:scale-[0.98] ${
    visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
  }`;

  const content = (
    <>
      <MessageCircle className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:animate-pulse" />
      <span className="hidden sm:inline">{t('contact.whatsappLabel')}</span>
    </>
  );

  if (waUrl) {
    return (
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('whatsapp_click', location.pathname)}
        aria-label={t('contact.whatsappLabel')}
        title={t('contact.whatsappLabel')}
        className={sharedClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        trackEvent('whatsapp_click', location.pathname);
        navigate('/contact');
      }}
      aria-label={t('contact.whatsappLabel')}
      title="WhatsApp number placeholder — routes to Contact form until configured"
      className={sharedClasses}
    >
      {content}
    </button>
  );
}
