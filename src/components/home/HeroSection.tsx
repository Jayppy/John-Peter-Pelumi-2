import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ASSET_IMAGES } from '../../config/defaults';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sanitizeExternalUrl } from '../../services/urlUtils';
import { SafeImage } from '../SafeImage';
import { ActionLink } from '../ui/Button';

export function HeroSection() {
  const { settings, pages } = useSiteData();
  const { t } = useLanguage();

  const homePage = pages.home;
  const customPortraitUrl = sanitizeExternalUrl(settings.portraitUrl);
  const portraitSrc = customPortraitUrl || ASSET_IMAGES.studioPortrait;

  return (
    <section className="border-b border-[var(--border-hairline)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-px bg-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium tracking-[0.16em] uppercase text-[var(--accent-gold)]">
                  {settings.brandTagline || t('hero.kicker')}
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.06]">
                John Peter Pelumi
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                {homePage?.sections?.heroStatement ||
                  'Building practical digital skills, honest entrepreneurship, and leadership pathways that help everyday people grow with clarity and discipline.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <ActionLink to="/how-it-works" variant="primary" size="lg">
                  <span>{t('hero.ctaPrimary')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </ActionLink>
                <ActionLink to="/what-i-do" variant="secondary" size="lg">
                  <span>{t('hero.ctaSecondary')}</span>
                </ActionLink>
              </div>
            </div>

            <div className="pt-6 border-t border-[var(--border-hairline)] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-[var(--text-muted)]">
              <Link to="/what-i-do" className="group block">
                <span className="block font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                  Digital Skills
                </span>
                <span>Freelancing Guidance</span>
              </Link>
              <Link to="/organization" className="group block">
                <span className="block font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                  NeoLife &amp; FHG
                </span>
                <span>Mentorship &amp; Growth</span>
              </Link>
              <Link to="/creative-work" className="group block">
                <span className="block font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                  74 Studio
                </span>
                <span>Creative Direction</span>
              </Link>
              <Link to="/resources/ebook" className="group block">
                <span className="block font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                  Free Resource
                </span>
                <span>AI Starter Pack</span>
              </Link>
            </div>
          </div>

          {/* Studio Portrait Frame */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 aspect-[4/3] lg:aspect-auto min-h-[340px] lg:min-h-[460px] border border-[var(--border-hairline)] bg-[#0F172A] relative overflow-hidden">
              <SafeImage
                src={portraitSrc}
                alt={settings.portraitAlt || 'John Peter Pelumi'}
                priority
                className="w-full h-full object-cover object-[50%_14%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-white">
                <div>
                  <p className="font-display text-lg font-bold leading-tight">
                    John Peter Pelumi
                  </p>
                  <p className="text-[11px] tracking-[0.12em] uppercase text-white/85">
                    74 Studio · Digital Skills · Mentorship
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
