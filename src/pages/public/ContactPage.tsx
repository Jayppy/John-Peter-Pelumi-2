import { ExternalLink, Mail, MessageCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ENQUIRY_CATEGORIES, EnquiryForm } from '../../components/EnquiryForm';
import { SeoHead } from '../../components/SeoHead';
import { useSiteData } from '../../contexts/SiteDataContext';
import { buildWhatsAppUrl, sanitizeExternalUrl } from '../../services/urlUtils';

export function ContactPage() {
  const { settings, socialLinks } = useSiteData();
  const [searchParams] = useSearchParams();
  const requestedCategory = searchParams.get('category') || '';
  const matchedCategory = ENQUIRY_CATEGORIES.find(
    (c) => c.toLowerCase() === requestedCategory.trim().toLowerCase()
  );

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber || '',
    settings.whatsappMessage || ''
  );

  return (
    <>
      <SeoHead
        path="/contact"
        title="Contact John Peter Pelumi"
        description="Get in touch regarding freelancing & digital skills, mentorship, NeoLife products, the business opportunity, or 74 Studio creative projects."
      />

      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
                  Get In Touch
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
                  Contact &amp; Enquiries
                </h1>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                  Use the enquiry form or connect through any active direct channel below.
                </p>
              </div>

              <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 mt-1 text-[var(--accent-gold)] shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Business Email</p>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {settings.contactEmail || 'Pending email address in Admin Settings'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-2 border-t border-[var(--border-hairline)]">
                  <MessageCircle className="w-4 h-4 mt-1 text-[var(--accent-neolife)] shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">WhatsApp</p>
                    {whatsappUrl ? (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-neolife)] underline underline-offset-4"
                      >
                        <span>Start WhatsApp Chat</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <p className="text-sm text-[var(--text-secondary)]">
                        WhatsApp number pending configuration in Admin Settings
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Social Channels
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {socialLinks
                    .filter((s) => s.visible)
                    .map((link) => {
                      const safe = sanitizeExternalUrl(link.url);
                      return (
                        <div
                          key={link.id}
                          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-[var(--text-primary)]">{link.platform}</span>
                          {safe ? (
                            <a
                              href={safe}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--accent-gold)] underline"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-[var(--text-muted)]">Pending URL</span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm defaultCategory={matchedCategory} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
