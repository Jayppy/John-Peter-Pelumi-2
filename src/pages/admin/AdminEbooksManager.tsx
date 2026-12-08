import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Info, Lock, Mail, RotateCcw, Upload } from 'lucide-react';
import { DEFAULT_EBOOK } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  type AdConnectorStatus,
  downloadAdminEbookPdf,
  fetchAdminIntegrationsStatus,
  sealContentAdmin,
  sendAdminTestEmail,
     uploadAdminEbookPdf,
} from '../../services/apiClient';
import {
  getAnalyticsEventsAdmin,
  getEbookConfig,
  getEmailDeliveriesAdmin,
  getLeadsAdmin,
  saveEbookConfig,
} from '../../services/firestoreService';
import type { AnalyticsEvent, EbookConfig, EmailDelivery, Lead } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return String(ts);
}

export function AdminEbooksManager() {
  const { user } = useAuth();
  const { refreshPublicData } = useSiteData();
  const [ebook, setEbook] = useState<EbookConfig>(DEFAULT_EBOOK);
  const [connectors, setConnectors] = useState<AdConnectorStatus | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [deliveries, setDeliveries] = useState<EmailDelivery[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [dataUnavailableNote, setDataUnavailableNote] = useState<string | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [emailCheckMsg, setEmailCheckMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      getEbookConfig(true),
      fetchAdminIntegrationsStatus(),
      getLeadsAdmin(),
      getEmailDeliveriesAdmin(),
      getAnalyticsEventsAdmin(),
    ]).then(([ebookRes, connRes, leadsRes, delivRes, eventsRes]) => {
      if (!mounted) return;
      if (ebookRes.status === 'fulfilled') setEbook(ebookRes.value);
      if (connRes.status === 'fulfilled') setConnectors(connRes.value);

      const failedReads: string[] = [];
      if (leadsRes.status === 'fulfilled') {
        setLeads(leadsRes.value.filter((l) => l.source === 'ebook'));
      } else {
        failedReads.push('leads');
      }
      if (delivRes.status === 'fulfilled') {
        setDeliveries(delivRes.value.filter((d) => d.templateType === 'ebook_delivery'));
      } else {
        failedReads.push('emailDeliveries');
      }
      if (eventsRes.status === 'fulfilled') {
        setEvents(eventsRes.value);
      } else {
        failedReads.push('analyticsEvents');
      }

      if (failedReads.length > 0) {
        setDataUnavailableNote(
          `Some Firestore collections (${failedReads.join(', ')}) are waiting for rule deployment or Admin sign-in verification.`
        );
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const funnelStats = useMemo(() => {
    const views = events.filter((e) => e.eventName === 'ebook_landing_view').length;
    const submits = events.filter((e) => e.eventName === 'ebook_submit').length;
    const deliveredEvents = events.filter((e) => e.eventName === 'ebook_delivered').length;
    const deliveredRecords = deliveries.filter((d) => d.status === 'sent').length;
    const delivered = Math.max(deliveredEvents, deliveredRecords);
    const pendingLeads = leads.filter((l) => l.deliveryStatus !== 'delivered').length;
    const conversionRate = views > 0 ? `${((leads.length / views) * 100).toFixed(1)}%` : '—';
    return { views, submits, totalLeads: leads.length, delivered, pendingLeads, conversionRate };
  }, [events, leads, deliveries]);

  const emailStageLabel = useMemo(() => {
    if (!connectors) return 'Checking email provider...';
    if (!connectors.emailProvider.configured) {
      return 'Email Provider Pending';
    }
    if (!ebook.pdfReady || !ebook.sealedPdfUrl) {
      return `Email Provider Configured (${connectors.emailProvider.provider}) · PDF Unavailable`;
    }
    if (funnelStats.delivered > 0) {
      return `Email Successfully Delivered (${funnelStats.delivered} sent via ${connectors.emailProvider.provider})`;
    }
    return `Email Provider Configured (${connectors.emailProvider.provider}) · Ready`;
  }, [connectors, ebook.pdfReady, ebook.sealedPdfUrl, funnelStats.delivered]);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setStatusMsg(null);
    try {
      const objectPath = await uploadAdminEbookPdf(file);
      const sealedPdfUrl = await sealContentAdmin(objectPath);
      const updatedEbook: EbookConfig = {
        ...ebook,
        pdfFileName: file.name,
        sealedPdfUrl,
        pdfReady: true,
      };
      await saveEbookConfig(updatedEbook);
      setEbook(updatedEbook);
      await refreshPublicData();
      setStatusMsg(`Uploaded, sealed, and saved "${file.name}". Ready for download verification.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const sanitized: EbookConfig = {
        ...ebook,
        pdfReady: Boolean(ebook.pdfReady && ebook.sealedPdfUrl),
      };
      await saveEbookConfig(sanitized);
      setEbook(sanitized);
      await refreshPublicData();
      setStatusMsg('eBook configuration saved.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    setEbook((prev) => ({
      ...DEFAULT_EBOOK,
      sealedPdfUrl: prev.sealedPdfUrl,
      pdfReady: Boolean(prev.pdfReady && prev.sealedPdfUrl),
    }));
    setStatusMsg('Loaded verified 6-page Student Digital Starter Pack metadata into the form. Click Save to persist.');
  };

  const handleEmailReadinessCheck = async () => {
    setCheckingEmail(true);
    setEmailCheckMsg(null);
    try {
      const res = await sendAdminTestEmail(user?.email || 'peculiarcustoms7@gmail.com');
      setEmailCheckMsg(`${res.deliveryStage || res.status}: ${res.detail}`);
    } catch (err) {
      setEmailCheckMsg(err instanceof Error ? err.message : 'Unable to verify email readiness.');
    } finally {
      setCheckingEmail(false);
    }
  };

  return (
    <AdminLayout
      title="AI eBook Pack & Funnel"
      subtitle="Manage Student Digital Starter Pack metadata, PDF readiness, email provider integration, and conversion metrics."
    >
      {/* Top KPI Reporting Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Landing Views', value: funnelStats.views },
          { label: 'eBook Leads', value: funnelStats.totalLeads },
          { label: 'Emails Delivered', value: funnelStats.delivered },
          { label: 'Pending Delivery', value: funnelStats.pendingLeads },
          { label: 'Submit Events', value: funnelStats.submits },
          { label: 'View-to-Lead', value: funnelStats.conversionRate },
        ].map((metric) => (
          <div key={metric.label} className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--text-muted)]">{metric.label}</p>
            <p className="text-xl font-mono font-semibold tabular-nums mt-1 text-[var(--text-primary)]">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {dataUnavailableNote && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          {dataUnavailableNote}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Metadata & PDF Upload Editor */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold">eBook Metadata &amp; Chapters</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Source document: Student_Digital_Starter_Pack_2026_779b5092.pdf (6 pages)
              </p>
            </div>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sync Verified PDF Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">eBook Title *</label>
              <input
                type="text"
                required
                value={ebook.title}
                onChange={(e) => setEbook({ ...ebook, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Deliverable Filename</label>
              <input
                type="text"
                value={ebook.pdfFileName}
                onChange={(e) => setEbook({ ...ebook, pdfFileName: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Subtitle</label>
            <input
              type="text"
              value={ebook.subtitle}
              onChange={(e) => setEbook({ ...ebook, subtitle: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={3}
              value={ebook.description}
              onChange={(e) => setEbook({ ...ebook, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Chapters / Topics Included (one per line)</label>
            <textarea
              rows={6}
              value={ebook.topics.join('\n')}
              onChange={(e) =>
                setEbook({
                  ...ebook,
                  topics: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={ebook.published}
              onChange={(e) => setEbook({ ...ebook, published: e.target.checked })}
            />
            <span>Show eBook landing page publicly at /resources/ebook</span>
          </label>

          {/* Secure Storage & Upload Section */}
          <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Private Cloud PDF Status
            </p>
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                <span className="text-[var(--text-muted)] shrink-0">Delivery Readiness</span>
                <span className="font-medium text-[var(--text-primary)] sm:text-right">
                  {ebook.pdfReady && ebook.sealedPdfUrl
                    ? 'PDF Sealed in Gated Storage'
                    : 'PDF Unavailable (Upload Required)'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                <span className="text-[var(--text-muted)] shrink-0">Verified Master File</span>
                <span className="font-mono text-[var(--text-secondary)] sm:text-right break-all">
                  {ebook.pdfFileName || 'No PDF uploaded yet'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer hover:bg-[var(--bg-canvas)]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPdf ? 'Uploading & Sealing Path...' : 'Upload PDF to Private Storage'}</span>
                <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
              </label>

              {ebook.pdfReady && ebook.sealedPdfUrl && (
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={async () => {
                    setDownloadingPdf(true);
                    setStatusMsg(null);
                    try {
                      await downloadAdminEbookPdf(
                        ebook.pdfFileName || 'Student_Digital_Starter_Pack.pdf'
                      );
                      setStatusMsg(
                        `Verified admin PDF stream for "${ebook.pdfFileName || 'Student_Digital_Starter_Pack.pdf'}".`
                      );
                    } catch (err) {
                      setStatusMsg(err instanceof Error ? err.message : 'Unable to stream PDF.');
                    } finally {
                      setDownloadingPdf(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingPdf ? 'Downloading...' : 'Verify Admin Stream'}</span>
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs font-medium text-[var(--accent-gold)]">{statusMsg}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save eBook Configuration'}
          </button>
        </form>

        {/* Right: Stage D Email & Secret Readiness */}
        <div className="xl:col-span-5 space-y-6">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
              <Mail className="w-4 h-4" />
              <span>Email &amp; Secret Integration Status</span>
            </div>

            <p className="text-sm font-medium text-[var(--text-primary)]">{emailStageLabel}</p>

            <div className="space-y-2 text-xs border-t border-[var(--border-hairline)] pt-3">
              {[
                {
                  label: 'Email Provider Configured',
                  ok: Boolean(connectors?.emailProvider.configured),
                  detail: connectors?.emailProvider.configured
                    ? `${connectors.emailProvider.provider.toUpperCase()} + sender present`
                    : 'Pending credentials or EMAIL_FROM',
                },
                {
                  label: 'Secure PDF Storage',
                  ok: Boolean(ebook.pdfReady && ebook.sealedPdfUrl),
                  detail:
                    ebook.pdfReady && ebook.sealedPdfUrl
                      ? 'Sealed gated path saved'
                      : 'PDF unavailable (Upload required)',
                },
                {
                  label: 'Email Successfully Delivered',
                  ok: funnelStats.delivered > 0,
                  detail: `${funnelStats.delivered} confirmed deliveries`,
                },
                {
                  label: 'Signing & Sealing Keys',
                  ok: Boolean(
                    connectors?.secrets?.sessionSecretConfigured &&
                      connectors?.secrets?.contentSealSecretConfigured
                  ),
                  detail:
                    connectors?.secrets?.sessionSecretConfigured &&
                    connectors?.secrets?.contentSealSecretConfigured
                      ? 'Active in backend runtime'
                      : 'Pending server configuration',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-3 py-2 border-b border-[var(--border-hairline)] last:border-none"
                >
                  <div className="flex items-center gap-2">
                    {row.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success-text)] shrink-0" />
                    ) : (
                      <Info className="w-3.5 h-3.5 text-[var(--status-warning-text)] shrink-0" />
                    )}
                    <span className="text-[var(--text-primary)] font-medium">{row.label}</span>
                  </div>
                  <span className="text-right text-[var(--text-muted)]">{row.detail}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleEmailReadinessCheck}
                disabled={checkingEmail}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{checkingEmail ? 'Checking...' : 'Verify Email Delivery Guard'}</span>
              </button>
              {emailCheckMsg && (
                <p className="text-xs text-[var(--text-secondary)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  {emailCheckMsg}
                </p>
              )}
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                Outbound emails stay paused automatically until both email credentials and a sealed Storage PDF exist.
              </p>
            </div>
          </div>

          {/* Infrastructure Dependency Notice */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-2.5 text-xs text-[var(--text-secondary)]">
            <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Remaining Activation Dependencies
            </h3>
            <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
              <li>Configure Supabase private eBook storage for this project.</li>
              <li>Grant backend IAM roles (Firestore &amp; Storage object access) to write leads/access logs and stream PDFs.</li>
              <li>Deploy finalized Firestore and Storage rules, then upload the verified 6-page PDF via this manager.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* eBook Leads & Delivery Log */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Recent eBook Leads &amp; Delivery Audit</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Showing real Firestore records for source = ebook only.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/admin/leads" className="underline underline-offset-4 text-[var(--text-primary)]">
              Open Full Leads CSV Manager
            </Link>
            <Link to="/admin/analytics" className="underline underline-offset-4 text-[var(--text-primary)]">
              Open Funnel &amp; Ads Analytics
            </Link>
          </div>
        </div>

        {leads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Newsletter</th>
                  <th className="py-2 pr-4 font-medium">Delivery Status</th>
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 font-medium">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 15).map((lead) => (
                  <tr key={lead.id} className="border-b border-[var(--border-hairline)] last:border-none">
                    <td className="py-2.5 pr-4 font-medium">{lead.name}</td>
                    <td className="py-2.5 pr-4 font-mono">{lead.email}</td>
                    <td className="py-2.5 pr-4">{lead.newsletterConsent ? 'Opted in' : 'No'}</td>
                    <td className="py-2.5 pr-4 font-mono">{lead.deliveryStatus || 'pending_configuration'}</td>
                    <td className="py-2.5 pr-4 font-mono">{lead.utmCampaign || lead.campaign || '—'}</td>
                    <td className="py-2.5 font-mono tabular-nums">{formatTimestamp(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)] py-4">
            No eBook leads have been stored yet.
          </p>
        )}
      </div>
    </AdminLayout>
  );
}
