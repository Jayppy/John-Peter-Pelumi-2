import { Link } from 'react-router-dom';
import { useConsentAnalytics } from '../contexts/ConsentAnalyticsContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../services/urlUtils';
import { JppLogo } from './JppLogo';

export function Footer() {
  const { settings, socialLinks } = useSiteData();
  const { t, language, setLanguage, availableLanguages, translationStatusNote } = useLanguage();
  const { selectedCurrency, setSelectedCurrency, currencies } = useCurrency();
  const { openPreferences } = useConsentAnalytics();

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-800 bg-[#0F172A] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <JppLogo size="sm" tone="light" />
            <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
              {settings.brandTagline || 'Entrepreneur & Freelancer'} — Building practical digital
              skills, honest business pathways, and creative work at 74 Studio.
            </p>
            <div className="text-xs text-slate-400 space-y-1">
              <p>
                Email:{' '}
                <span className="text-slate-200">
                  {settings.contactEmail || 'Pending contact email (editable in Admin)'}
                </span>
              </p>
              <p>
                WhatsApp:{' '}
                <span className="text-slate-200">
                  {settings.whatsappNumber || 'Pending WhatsApp number (editable in Admin)'}
                </span>
              </p>
            </div>
            {translationStatusNote && (
              <p className="text-xs text-slate-300 border border-slate-700 bg-slate-900 p-2.5">
                {translationStatusNote}
              </p>
            )}
          </div>

          {/* Primary & Secondary Navigation */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-white transition-colors">{t('nav.home')}</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">{t('nav.about')}</Link></li>
              <li><Link to="/what-i-do" className="hover:text-white transition-colors">{t('nav.whatIDo')}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">{t('nav.howItWorks')}</Link></li>
              <li><Link to="/organization" className="hover:text-white transition-colors">{t('nav.organization')}</Link></li>
              <li><Link to="/my-journey" className="hover:text-white transition-colors">{t('nav.myJourney')}</Link></li>
              <li><Link to="/products" className="hover:text-white transition-colors">{t('nav.products')}</Link></li>
              <li><Link to="/business-opportunity" className="hover:text-white transition-colors">{t('nav.businessOpportunity')}</Link></li>
            </ul>
          </div>

          {/* Resources & Studio */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Resources &amp; Studio
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/creative-work" className="hover:text-white transition-colors">{t('nav.creativeWork')}</Link></li>
              <li>
                <a
                  href={sanitizeExternalUrl(settings.studio74Url || 'https://74-studio.com')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline underline-offset-2 transition-colors"
                >
                  74-studio.com
                </a>
              </li>
              <li><Link to="/resources/ebook" className="hover:text-white transition-colors">{t('nav.ebook')}</Link></li>
              <li><Link to="/resources" className="hover:text-white transition-colors">{t('nav.resources')}</Link></li>
              <li><Link to="/insights" className="hover:text-white transition-colors">{t('nav.insights')}</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">{t('nav.contact')}</Link></li>
            </ul>
          </div>

          {/* Language, Currency & Legal */}
          <div className="space-y-4">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-white">
              Preferences &amp; Legal
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="footer-lang" className="block text-xs text-slate-400 mb-1">
                  Language
                </label>
                <select
                  id="footer-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-700 bg-slate-800 text-white"
                >
                  {availableLanguages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="footer-currency" className="block text-xs text-slate-400 mb-1">
                  Currency
                </label>
                <select
                  id="footer-currency"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-700 bg-slate-800 text-white tabular-nums"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <ul className="space-y-2 text-xs">
              <li><Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link to="/cookie-policy" className="hover:text-white transition-colors">Cookie Policy</Link></li>
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
                >
                  {t('cookie.manage')}
                </button>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-white transition-colors">
                  {t('nav.admin')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Social channels & compliance disclosures */}
        <div className="mt-10 pt-8 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="space-y-1 max-w-2xl">
            <p>
              Independent personal platform of John Peter Pelumi. Not the official corporate
              website of NeoLife International or Faith Heroic Generation (FHG).
            </p>
            <p>
              &copy; {year} John Peter Pelumi. {t('footer.rights')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {socialLinks
              .filter((s) => s.visible)
              .map((s) => {
                const safe = sanitizeExternalUrl(s.url);
                return safe ? (
                  <a
                    key={s.id}
                    href={safe}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-200 hover:text-amber-400 underline underline-offset-2 transition-colors"
                  >
                    {s.platform}
                  </a>
                ) : (
                  <Link
                    key={s.id}
                    to="/contact"
                    className="text-slate-400 hover:text-white transition-colors"
                    title={`${s.platform} link can be configured in Admin Settings`}
                  >
                    {s.platform}
                  </Link>
                );
              })}
          </div>
        </div>
      </div>
    </footer>
  );
}
