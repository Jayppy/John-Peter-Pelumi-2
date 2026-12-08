import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { JppLogo } from './JppLogo';
import { ActionLink } from './ui/Button';
import { DropdownMenu } from './ui/DropdownMenu';
import { ThemeSwitcher } from './ui/ThemeSwitcher';

export function Navbar() {
  const { t, language, setLanguage, availableLanguages } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  const primaryLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/what-i-do', label: t('nav.whatIDo') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/organization', label: t('nav.organization') },
    { to: '/resources', label: t('nav.books') },
  ];

  const secondaryLinks = [
    { to: '/resources/ebook', label: t('nav.ebook') },
    { to: '/products', label: t('nav.products') },
    { to: '/business-opportunity', label: t('nav.businessOpportunity') },
    { to: '/creative-work', label: t('nav.creativeWork') },
    { to: '/my-journey', label: t('nav.myJourney') },
    { to: '/insights', label: t('nav.insights') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand Mark */}
        <Link to="/" aria-label="John Peter Pelumi Home" className="shrink-0">
          <JppLogo size="sm" />
        </Link>

        {/* Zone 2: Clean Single-Line Text Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden xl:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
        >
          {primaryLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-200 ${
                  isActive
                    ? 'text-[var(--text-primary)] font-semibold border-[var(--accent-royal)]'
                    : 'border-transparent hover:text-[var(--accent-royal)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          <DropdownMenu label={t('nav.more')} items={secondaryLinks} />
        </nav>

        {/* Zone 3: Theme Switcher + Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <ThemeSwitcher />

          <ActionLink to="/contact" size="sm" className="hidden sm:inline-flex px-4 py-2 text-sm">
            {t('nav.contact')}
          </ActionLink>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            className="xl:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="xl:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-5 space-y-4 max-h-[calc(100vh-4rem)] overflow-y-auto"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {[...primaryLinks, ...secondaryLinks, { to: '/contact', label: t('nav.contact') }].map(
              (item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-3 min-h-[44px] flex items-center text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <label className="text-xs text-[var(--text-muted)]" htmlFor="mobile-lang-select">
              Language
            </label>
            <select
              id="mobile-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="px-3 py-2 min-h-[40px] text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
            >
              {availableLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
