import { useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useSiteData } from '../contexts/SiteDataContext';

interface SeoHeadProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article' | 'product';
  structuredData?: Record<string, unknown>;
}

export function SeoHead({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  structuredData,
}: SeoHeadProps) {
  const { settings } = useSiteData();
  const { language, availableLanguages } = useLanguage();

  const finalTitle = title
    ? `${title} | ${settings.siteTitle || 'John Peter Pelumi'}`
    : settings.defaultSeoTitle || 'John Peter Pelumi – Entrepreneur & Freelancer';
  const finalDescription =
    description ||
    settings.defaultSeoDescription ||
    'Personal brand, digital skills education, NeoLife product discovery, and 74 Studio creative showcase.';

  useEffect(() => {
    document.title = finalTitle;

    const setMeta = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setMeta('name', 'description', finalDescription);
    setMeta('property', 'og:title', finalTitle);
    setMeta('property', 'og:description', finalDescription);
    setMeta('property', 'og:type', type);
    setMeta('name', 'twitter:title', finalTitle);
    setMeta('name', 'twitter:description', finalDescription);
    if (image) {
      const absoluteImg = image.startsWith('http')
        ? image
        : `${window.location.origin}${image}`;
      setMeta('property', 'og:image', absoluteImg);
      setMeta('name', 'twitter:image', absoluteImg);
    }

    const canonicalUrl = `${window.location.origin}${path}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // Update hreflang links cleanly
    document.querySelectorAll('link[data-jpp-hreflang="true"]').forEach((n) => n.remove());
    availableLanguages.forEach((lang) => {
      const link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', lang.code);
      link.setAttribute('href', `${canonicalUrl}${lang.code === 'en' ? '' : `?lang=${lang.code}`}`);
      link.setAttribute('data-jpp-hreflang', 'true');
      document.head.appendChild(link);
    });

    // Structured JSON-LD
    const existingScript = document.getElementById('jpp-structured-data');
    if (existingScript) existingScript.remove();
    const jsonLd = structuredData || {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'John Peter Pelumi',
      jobTitle: 'Entrepreneur & Freelancer',
      url: window.location.origin,
      description: finalDescription,
    };
    const script = document.createElement('script');
    script.id = 'jpp-structured-data';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }, [finalTitle, finalDescription, path, image, type, language, availableLanguages, structuredData]);

  return null;
}
