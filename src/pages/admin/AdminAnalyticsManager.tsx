import { useEffect, useState } from 'react';
import { fetchAdminIntegrationsStatus, type AdConnectorStatus } from '../../services/apiClient';
import {
  getAnalyticsEventsAdmin,
  getEmailDeliveriesAdmin,
  getLeadsAdmin,
} from '../../services/firestoreService';
import type { AnalyticsEvent, EmailDelivery, Lead } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminAnalyticsManager() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [connectors, setConnectors] = useState<AdConnectorStatus | null>(null);

  useEffect(() => {
    Promise.all([
      getAnalyticsEventsAdmin().catch(() => []),
      getLeadsAdmin().catch(() => []),
      getEmailDeliveriesAdmin().catch(() => []),
      fetchAdminIntegrationsStatus().catch(() => null),
    ]).then(([ev, ld, del, conn]) => {
      setEvents(ev);
      setLeads(ld);
      setDeliveries(del);
      setConnectors(conn);
    });
  }, []);

  const countByEvent = (name: string) => events.filter((e) => e.eventName === name).length;

  const pageViews = countByEvent('page_view');
  const ebookLanding = countByEvent('ebook_landing_view');
  const ebookSubmits = countByEvent('ebook_submit');
  const ebookDelivered = countByEvent('ebook_delivered');
  const unlocks = countByEvent('resource_unlock');
  const downloads = countByEvent('resource_download');
  const shopClicks = countByEvent('shop_now_click');
  const registerClicks = countByEvent('register_click');
  const whatsappClicks = countByEvent('whatsapp_click');
  const studioClicks = countByEvent('studio74_click');

  return (
    <AdminLayout
      title="Analytics & Advertising Performance"
      subtitle="Explicitly separates first-party website analytics from Google Ads and Meta imported data."
    >
      {/* Section 1: First-Party Website Analytics */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Source 01 · Collected Directly by Website
          </p>
          <h2 className="font-display text-2xl font-semibold">First-Party Funnel &amp; Activity</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'Page Views', val: pageViews },
            { label: 'eBook Views', val: ebookLanding },
            { label: 'eBook Submits', val: ebookSubmits },
            { label: 'eBook Delivered', val: ebookDelivered },
            { label: 'Resource Unlocks', val: unlocks },
            { label: 'Resource Downloads', val: downloads },
            { label: 'Shop Now Clicks', val: shopClicks },
            { label: 'Register Clicks', val: registerClicks },
            { label: 'WhatsApp Clicks', val: whatsappClicks },
            { label: '74 Studio Clicks', val: studioClicks },
          ].map((m) => (
            <div key={m.label} className="border border-[var(--border-hairline)] p-4 bg-[var(--bg-canvas)]">
              <p className="text-xs text-[var(--text-muted)]">{m.label}</p>
              <p className="text-xl font-mono font-semibold tabular-nums mt-1">{m.val}</p>
            </div>
          ))}
        </div>

        <div className="text-xs text-[var(--text-secondary)] pt-2">
          Total captured leads: <strong className="font-mono tabular-nums">{leads.length}</strong> · eBook view-to-submit rate:{' '}
          <strong className="font-mono tabular-nums">
            {ebookLanding > 0 ? `${((ebookSubmits / ebookLanding) * 100).toFixed(1)}%` : '—'}
          </strong>
        </div>
      </div>

      {/* Section 2 & 3: Google Ads & Meta Imported Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-3">
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Source 02 · Google Ads API
          </p>
          <h2 className="font-display text-2xl font-semibold">Google Ads Campaigns</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {connectors?.googleAds.note ||
              'Google Ads connector unavailable until authenticated OAuth and developer token are configured.'}
          </p>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            Impressions · Clicks · Spend · Cost Per Lead: <strong>Unavailable (not connected)</strong>. Zero estimated or fabricated spend figures are shown.
          </div>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-3">
          <p className="text-xs uppercase tracking-wider text-[var(--accent-gold)] font-medium">
            Source 03 · Meta Conversions &amp; Marketing API
          </p>
          <h2 className="font-display text-2xl font-semibold">Meta Ad Campaigns</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {connectors?.metaCapi.note ||
              'Meta Marketing API not connected. Configure Meta Pixel ID and Conversions API token in server environment.'}
          </p>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
            Impressions · Clicks · Spend · Cost Per Lead: <strong>Unavailable (not connected)</strong>.
          </div>
        </div>
      </div>

      {/* Email Deliveries Log */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold">Email Delivery Audit Log</h2>
        {deliveries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Recipient</th>
                  <th className="py-2 pr-4 font-medium">Template</th>
                  <th className="py-2 pr-4 font-medium">Provider</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody>
                {deliveries.slice(0, 20).map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border-hairline)] last:border-none">
                    <td className="py-2.5 pr-4 font-mono">{d.recipientEmail}</td>
                    <td className="py-2.5 pr-4">{d.templateType}</td>
                    <td className="py-2.5 pr-4">{d.provider}</td>
                    <td className="py-2.5 pr-4 capitalize">{d.status}</td>
                    <td className="py-2.5 text-[var(--text-muted)]">{d.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">No email workflow attempts logged yet.</p>
        )}
      </div>
    </AdminLayout>
  );
}
