import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import {
  deleteDocumentById,
  getEnquiriesAdmin,
  updateEnquiryStatus,
} from '../../services/firestoreService';
import type { Enquiry, EnquiryStatus } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminEnquiriesManager() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Enquiry | null>(null);

  const load = async () => {
    const list = await getEnquiriesAdmin().catch(() => []);
    setEnquiries(list);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = enquiries.filter((e) => statusFilter === 'all' || e.status === statusFilter);

  const handleStatusChange = async (enq: Enquiry, nextStatus: EnquiryStatus) => {
    await updateEnquiryStatus(enq.id, nextStatus, enq);
    await load();
  };

  return (
    <AdminLayout
      title="Enquiries Inbox"
      subtitle="Review messages from Contact, What I Do, and Business Opportunity forms."
    >
      <div className="flex flex-wrap gap-2">
        {['all', 'new', 'reviewed', 'replied', 'archived'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 text-xs font-medium capitalize ${
              statusFilter === s
                ? 'bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map((enq) => (
            <div
              key={enq.id}
              className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {enq.category} · {enq.sourcePage || '/contact'}
                  </p>
                  <h3 className="font-display text-xl font-semibold">{enq.fullName}</h3>
                  <p className="text-xs font-mono text-[var(--text-secondary)]">
                    {enq.email} {enq.whatsapp ? `· WhatsApp: ${enq.whatsapp}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={enq.status}
                    onChange={(e) => handleStatusChange(enq, e.target.value as EnquiryStatus)}
                    className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)] capitalize"
                  >
                    <option value="new">New</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(enq)}
                    className="p-1.5 text-red-700 dark:text-red-400 border border-[var(--border-hairline)]"
                    aria-label="Delete enquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line border-t border-[var(--border-hairline)] pt-3">
                {enq.message}
              </p>
            </div>
          ))
        ) : (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 text-center text-xs text-[var(--text-muted)]">
            No enquiries in this status view.
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        description={`Remove enquiry from ${deleteTarget?.fullName}?`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteDocumentById('enquiries', deleteTarget.id);
          setDeleteTarget(null);
          await load();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
