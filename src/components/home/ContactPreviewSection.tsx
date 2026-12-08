import { Mail, MessageCircle } from 'lucide-react';
import { useSiteData } from '../../contexts/SiteDataContext';
import { buildWhatsAppUrl, sanitizeExternalUrl } from '../../services/urlUtils';
import { EnquiryForm } from '../EnquiryForm';
import { RevealSection } from '../RevealSection';
import { SectionHeading } from '../ui/SectionHeading';

const DISCUSSION_TOPICS = [
  'Learning practical digital skills',
  'Freelancing opportunities & client readiness',
  'Business development & mentorship',
  'NeoLife products & business opportunity',
  'Mentorship & creative collaboration',
] as const;

export function ContactPreviewSection() {
  const { settings, socialLinks } = useSiteData();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber || '',
    settings.whatsappMessage || ''
  );

  return (
    <RevealSection>
      <section id="contact-preview">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <SectionHeading
                kicker="09. Contact &amp; Enquiries"
                title="Start a Conversation"
                subtitle="Reach out directly to discuss any of the areas below. Every enquiry is reviewed personally."
              />

              <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                {DISCUSSION_TOPICS.map((topic) => (
                  <li key={topic} className="flex items-start gap-2.5">
                    <span className="text-[var(--accent-gold)]" aria-hidden="true">
                      ·
                    </span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 pt-4 border-t border-[var(--border-hairline)] text-xs sm:text-sm">
                <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                  <Mail className="w-4 h-4 text-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                  <span>
                    {settings.contactEmail ||
                      'Contact email placeholder (editable in Admin Settings)'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[var(--text-secondary)]">
                  <MessageCircle
                    className="w-4 h-4 text-[var(--accent-neolife)] shrink-0"
                    aria-hidden="true"
                  />
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline underline-offset-4 text-[var(--accent-neolife)]"
                    >
                      WhatsApp Direct ({settings.whatsappNumber})
                    </a>
                  ) : (
                    <span>
                      WhatsApp placeholder (configurable in Admin Settings)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  {socialLinks
                    .filter((s) => s.visible && s.id !== 'whatsapp')
                    .map((link) => {
                      const safe = sanitizeExternalUrl(link.url);
                      return safe ? (
                        <a
                          key={link.id}
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)]"
                        >
                          {link.platform}
                        </a>
                      ) : (
                        <span key={link.id} className="text-xs text-[var(--text-muted)]">
                          {link.platform} (pending link)
                        </span>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm compact />
            </div>
          </div>
        </div>
      </section>
    </RevealSection>
  );
}
