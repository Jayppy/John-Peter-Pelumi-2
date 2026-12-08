import { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  getAnalyticsEventsAdmin,
  getEnquiriesAdmin,
  getLeadsAdmin,
  seedInitialFoundationAdmin,
} from '../../services/firestoreService';
import type { AnalyticsEvent, Enquiry, Lead } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminDashboardPage() {
  const { refreshPublicData } = useSiteData();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ev, ld, enq] = await Promise.all([
        getAnalyticsEventsAdmin().catch(() => []),
        getLeadsAdmin().catch(() => []),
        getEnquiriesAdmin().catch(() => []),
      ]);
      setEvents(ev);
      setLeads(ld);
      setEnquiries(enq);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSeedFoundation = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      await seedInitialFoundationAdmin();
      await refreshPublicData();
      setSeedMessage('Initial page copy, categories, currencies, and eBook structure saved to Firestore.');
    } catch (err) {
      setSeedMessage(err instanceof Error ? err.message : 'Unable to seed initial content.');
    } finally {
      setSeeding(false);
    }
  };

  const pageViews = events.filter((e) => e.eventName === 'page_view').length;
  const ebookDownloads = leads.filter((l) => l.source === 'ebook').length;
  const resourceUnlocks = leads.filter((l) => l.source === 'resource_unlock').length;
  const conversionRate =
    pageViews > 0 ? `${(((leads.length + enquiries.length) / pageViews) * 100).toFixed(1)}%` : '—';

  // Popular pages from real events
  const pageCounts = new Map<string, number>();
  events
    .filter((e) => e.eventName === 'page_view')
    .forEach((e) => pageCounts.set(e.path, (pageCounts.get(e.path) || 0) + 1));
  const popularPages = Array.from(pageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // Traffic sources from real UTM / referrer
  const sourceCounts = new Map<string, number>();
  events.forEach((e) => {
    const src = e.utmSource || (e.referrer ? new URL(e.referrer).hostname : 'Direct');
    sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
  });
  const topSources = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Real-time metrics computed strictly from captured Firestore records—never fabricated."
    >
      {/* Foundation Bootstrap Utility */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Firestore Content Foundation
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Sync default page copy, NeoLife categories, currencies, and eBook structure into Firestore if not initialized yet.
          </p>
          {seedMessage && (
            <p className="text-xs text-[var(--accent-neolife)] font-medium pt-1">{seedMessage}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleSeedFoundation}
          disabled={seeding}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Database className="w-3.5 h-3.5" />
          <span>{seeding ? 'Syncing...' : 'Sync Starter Foundation'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Page Views', value: loading ? '...' : String(pageViews) },
          { label: 'Email Leads', value: loading ? '...' : String(leads.length) },
          { label: 'eBook Requests', value: loading ? '...' : String(ebookDownloads) },
          { label: 'Resource Unlocks', value: loading ? '...' : String(resourceUnlocks) },
          { label: 'Enquiries', value: loading ? '...' : String(enquiries.length) },
          { label: 'Conversion Rate', value: loading ? '...' : conversionRate },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 space-y-1"
          >
            <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Popular Pages</h2>
            <Link to="/admin/analytics" className="text-xs underline">
              Full Analytics
            </Link>
          </div>
          {popularPages.length > 0 ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                  <th className="py-2 font-medium">Route</th>
                  <th className="py-2 font-medium text-right">Views</th>
                </tr>
              </thead>
              <tbody>
                {popularPages.map(([path, count]) => (
                  <tr key={path} className="border-b border-[var(--border-hairline)] last:border-none">
                    <td className="py-2.5 font-mono">{path}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No page views recorded yet. Real visitor activity appears here automatically.
            </p>
          )}
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Traffic Sources</h2>
            <Link to="/admin/leads" className="text-xs underline">
              Inspect Leads
            </Link>
          </div>
          {topSources.length > 0 ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                  <th className="py-2 font-medium">Source / Referrer</th>
                  <th className="py-2 font-medium text-right">Events</th>
                </tr>
              </thead>
              <tbody>
                {topSources.map(([src, count]) => (
                  <tr key={src} className="border-b border-[var(--border-hairline)] last:border-none">
                    <td className="py-2.5">{src}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No traffic source events recorded yet.
            </p>
          )}
        </div>
      </div>

      {/* Recent Enquiries */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Recent Enquiries</h2>
          <Link to="/admin/enquiries" className="text-xs underline">
            Manage All
          </Link>
        </div>
        {enquiries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.slice(0, 5).map((enq) => (
                  <tr key={enq.id} className="border-b border-[var(--border-hairline)] last:border-none">
                    <td className="py-2.5 pr-4 font-medium">{enq.fullName}</td>
                    <td className="py-2.5 pr-4">{enq.category}</td>
                    <td className="py-2.5 pr-4 font-mono">{enq.email}</td>
                    <td className="py-2.5 capitalize">{enq.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)] py-6 text-center">
            No enquiries submitted yet.
          </p>
        )}
      </div>
    </AdminLayout>
  );
}
