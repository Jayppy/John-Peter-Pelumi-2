import { useEffect, useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { getLeadsAdmin } from '../../services/firestoreService';
import type { Lead } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return String(ts);
}

export function AdminLeadsManager() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [consentFilter, setConsentFilter] = useState('all');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  useEffect(() => {
    getLeadsAdmin().then(setLeads).catch(() => setLeads([]));
  }, []);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const q = search.trim().toLowerCase();
      const matchText =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (l.campaign || '').toLowerCase().includes(q);
      const matchSource = sourceFilter === 'all' || l.source === sourceFilter;
      const matchConsent =
        consentFilter === 'all' ||
        (consentFilter === 'yes' && l.newsletterConsent) ||
        (consentFilter === 'no' && !l.newsletterConsent);
      return matchText && matchSource && matchConsent;
    });
  }, [leads, search, sourceFilter, consentFilter]);

  const exportCsv = () => {
    const headers = ['Name', 'Email', 'Source', 'Category', 'NewsletterConsent', 'Campaign', 'DeliveryStatus'];
    const rows = filtered.map((l) => [
      l.name,
      l.email,
      l.source,
      l.interestCategory || '',
      String(l.newsletterConsent),
      l.utmCampaign || l.campaign || '',
      l.deliveryStatus || '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jpp-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout
      title="Captured Leads"
      subtitle="Protected lead database for eBook requests and 30-day gated content unlocks."
    >
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, campaign..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          >
            <option value="all">All Sources</option>
            <option value="ebook">eBook Funnel</option>
            <option value="resource_unlock">Resource Unlock</option>
            <option value="newsletter">Newsletter</option>
          </select>
          <select
            value={consentFilter}
            onChange={(e) => setConsentFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          >
            <option value="all">All Newsletter Status</option>
            <option value="yes">Opted-in</option>
            <option value="no">Not Opted-in</option>
          </select>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV</span>
        </button>
      </div>

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        {filtered.length > 0 ? (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Email</th>
                <th className="p-3 font-medium">Source</th>
                <th className="p-3 font-medium">Newsletter</th>
                <th className="p-3 font-medium">Campaign</th>
                <th className="p-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => setSelectedLead(l)}
                  className="border-b border-[var(--border-hairline)] last:border-none hover:bg-[var(--bg-surface)] cursor-pointer"
                >
                  <td className="p-3 font-medium">{l.name}</td>
                  <td className="p-3 font-mono">{l.email}</td>
                  <td className="p-3">{l.source}</td>
                  <td className="p-3">{l.newsletterConsent ? 'Consented' : 'No'}</td>
                  <td className="p-3 font-mono">{l.utmCampaign || l.campaign || '—'}</td>
                  <td className="p-3 font-mono tabular-nums">{formatTimestamp(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
            No leads match the current filters.
          </p>
        )}
      </div>

      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h2 className="font-display text-xl font-semibold">Lead Inspection</h2>
              <button type="button" onClick={() => setSelectedLead(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div><dt className="text-[var(--text-muted)]">Name</dt><dd className="font-medium">{selectedLead.name}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Email</dt><dd className="font-mono">{selectedLead.email}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Source</dt><dd>{selectedLead.source}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Interest</dt><dd>{selectedLead.interestCategory || '—'}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Newsletter Consent</dt><dd>{selectedLead.newsletterConsent ? 'Yes' : 'No'}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Consent Timestamp</dt><dd className="font-mono">{selectedLead.consentTimestamp || '—'}</dd></div>
              <div><dt className="text-[var(--text-muted)]">UTM Source / Medium</dt><dd className="font-mono">{selectedLead.utmSource || '—'} / {selectedLead.utmMedium || '—'}</dd></div>
              <div><dt className="text-[var(--text-muted)]">Delivery Status</dt><dd>{selectedLead.deliveryStatus || '—'}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
