import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  downloadAuthorizedResource,
  sealContentAdmin,
  unsealProtectedContent,
} from '../../services/apiClient';
import {
  deleteDocumentById,
  deleteStorageObject,
  getAnalyticsEventsAdmin,
  getResources,
  saveResource,
  uploadStorageFile,
} from '../../services/firestoreService';
import { createDocId } from '../../services/urlUtils';
import type { ResourceItem } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

const CATEGORIES = [
  'AI & Technology',
  'Freelancing',
  'Entrepreneurship',
  'Leadership',
  'Business Opportunities',
  'NeoLife & Product Education',
];

export function AdminResourcesManager() {
  const { refreshPublicData } = useSiteData();
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [downloadCounts, setDownloadCounts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<Omit<ResourceItem, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResourceItem | null>(null);

  const load = async () => {
    const [list, events] = await Promise.all([
      getResources(true).catch(() => []),
      getAnalyticsEventsAdmin().catch(() => []),
    ]);
    setResources(list);
    const counts: Record<string, number> = {};
    events
      .filter((e) => e.eventName === 'resource_download' && e.itemId)
      .forEach((e) => {
        counts[e.itemId!] = (counts[e.itemId!] || 0) + 1;
      });
    setDownloadCounts(counts);
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const url = await uploadStorageFile('gated', 'resources', file);
      const sealedFileUrl = await sealContentAdmin(url);
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      setEditing({
        ...editing,
        fileName: file.name,
        fileSizeLabel: sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
        sealedFileUrl,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      await saveResource(editing, isNew);
      await load();
      await refreshPublicData();
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Resources Library Manager"
      subtitle="Upload downloadable PDFs and workbooks, configure gating, and review real download counts."
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({
              id: createDocId('res'),
              title: '',
              description: '',
              category: 'AI & Technology',
              fileName: '',
              fileSizeLabel: '',
              sealedFileUrl: '',
              isGated: true,
              downloadCount: 0,
              published: true,
            });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Resource</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Resource Title *</label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading & Sealing...' : 'Upload / Replace File'}</span>
              <input type="file" onChange={handleFileUpload} className="hidden" />
            </label>
            {editing.fileName && (
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {editing.fileName} ({editing.fileSizeLabel})
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.isGated}
                onChange={(e) => setEditing({ ...editing, isGated: e.target.checked })}
              />
              <span>Require Email Unlock</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published</span>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
            >
              {saving ? 'Saving...' : 'Save Resource'}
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

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        {resources.length > 0 ? (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                <th className="p-3 font-medium">Title</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">File</th>
                <th className="p-3 font-medium text-right">Downloads</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border-hairline)] last:border-none">
                  <td className="p-3 font-medium">{r.title}</td>
                  <td className="p-3">{r.category}</td>
                  <td className="p-3 font-mono">{r.fileName || 'Pending'}</td>
                  <td className="p-3 text-right font-mono tabular-nums">
                    {downloadCounts[r.id] || 0}
                  </td>
                  <td className="p-3">{r.published ? 'Published' : 'Draft'}</td>
                  <td className="p-3 text-right space-x-3">
                    {r.sealedFileUrl && (
                      <button
                        type="button"
                        onClick={() => downloadAuthorizedResource(r.id, r.fileName || 'resource.pdf', true)}
                        className="inline-flex items-center gap-1 underline"
                        title="Verify admin download"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing(r);
                      }}
                      className="underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      className="text-red-700 dark:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
            No resources uploaded yet.
          </p>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Resource"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (deleteTarget.sealedFileUrl) {
            const path = await unsealProtectedContent(deleteTarget.sealedFileUrl, true).catch(() => '');
            if (path) await deleteStorageObject(path).catch(() => {});
          }
          await deleteDocumentById('resources', deleteTarget.id);
          setDeleteTarget(null);
          await load();
          await refreshPublicData();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
