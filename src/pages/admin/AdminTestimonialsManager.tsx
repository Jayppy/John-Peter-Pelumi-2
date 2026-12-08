import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  deleteDocumentById,
  getTestimonials,
  saveTestimonial,
} from '../../services/firestoreService';
import { createDocId } from '../../services/urlUtils';
import type { Testimonial } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

const EMPTY_TESTIMONIAL: Omit<Testimonial, 'createdAt' | 'updatedAt'> = {
  id: '',
  authorName: '',
  role: '',
  context: '',
  quote: '',
  category: 'product',
  published: false,
};

export function AdminTestimonialsManager() {
  const { refreshPublicData } = useSiteData();
  const [items, setItems] = useState<Testimonial[]>([]);
  const [editing, setEditing] = useState<Omit<Testimonial, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const list = await getTestimonials(true).catch(() => []);
    setItems(list);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.authorName.trim() || !editing.quote.trim()) return;
    setSaving(true);
    try {
      await saveTestimonial(editing, isNew);
      await load();
      await refreshPublicData();
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteDocumentById('testimonials', deleteTarget.id);
    setDeleteTarget(null);
    await load();
    await refreshPublicData();
  };

  return (
    <AdminLayout
      title="Testimonials Manager"
      subtitle="Only add genuine, authorized customer or mentee testimonials. Never fabricate reviews."
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-secondary)]">
          Testimonials stay hidden from public pages until published here.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({ ...EMPTY_TESTIMONIAL, id: createDocId('test') });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Authorized Testimonial</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={editing.authorName}
                onChange={(e) => setEditing({ ...editing, authorName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Role / Location</label>
              <input
                type="text"
                value={editing.role || ''}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as Testimonial['category'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                <option value="product">NeoLife Product</option>
                <option value="mentorship">Freelancing &amp; Mentorship</option>
                <option value="business">Business Opportunity</option>
                <option value="creative">74 Studio</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Authorized Quote *</label>
            <textarea
              rows={3}
              required
              value={editing.quote}
              onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={editing.published}
              onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
            />
            <span>Publish on Public Website</span>
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
            >
              {saving ? 'Saving...' : 'Save Testimonial'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs border border-[var(--border-hairline)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        {items.length > 0 ? (
          <div className="divide-y divide-[var(--border-hairline)]">
            {items.map((t) => (
              <div key={t.id} className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.authorName} · {t.category} · {t.published ? 'Published' : 'Draft'}
                  </p>
                  <p className="text-sm text-[var(--text-primary)]">“{t.quote}”</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNew(false);
                      setEditing(t);
                    }}
                    className="underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    className="text-red-700 dark:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
            No testimonials recorded. Add only genuine, authorized feedback.
          </p>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Testimonial"
        description={`Remove testimonial from ${deleteTarget?.authorName}?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
