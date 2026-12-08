import { useEffect, useState } from 'react';
import { DEFAULT_PAGES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';
import { getAllPagesAdmin, savePageContent } from '../../services/firestoreService';
import type { PageContent } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminPagesManager() {
  const { refreshPublicData } = useSiteData();
  const [pagesList, setPagesList] = useState<PageContent[]>(Object.values(DEFAULT_PAGES));
  const [selectedSlug, setSelectedSlug] = useState<string>('home');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    getAllPagesAdmin()
      .then((list) => {
        if (list.length) setPagesList(list);
      })
      .catch(() => {});
  }, []);

  const current = pagesList.find((p) => p.slug === selectedSlug) || DEFAULT_PAGES[selectedSlug];

  const updateCurrentField = (field: keyof PageContent, value: unknown) => {
    setPagesList((prev) =>
      prev.map((p) => (p.slug === selectedSlug ? { ...p, [field]: value } : p))
    );
  };

  const updateSectionKey = (key: string, value: string) => {
    setPagesList((prev) =>
      prev.map((p) =>
        p.slug === selectedSlug
          ? { ...p, sections: { ...(p.sections || {}), [key]: value } }
          : p
      )
    );
  };

  const handleSave = async () => {
    if (!current) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await savePageContent(current.slug, current);
      await refreshPublicData();
      setStatusMsg(`Saved "${current.title}" successfully.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Pages & Editorial Content"
      subtitle="Edit copy for Home, About, My Journey (including FHG section), What I Do, Business Opportunity, and Legal pages."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Page Selector */}
        <div className="lg:col-span-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 space-y-1 self-start">
          {pagesList.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => {
                setSelectedSlug(p.slug);
                setStatusMsg(null);
              }}
              className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
                selectedSlug === p.slug
                  ? 'bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        {/* Editor */}
        {current && (
          <div className="lg:col-span-9 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-xs font-mono text-[var(--text-muted)]">/{current.slug}</p>
                <h2 className="font-display text-2xl font-semibold">{current.title}</h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={current.published}
                  onChange={(e) => updateCurrentField('published', e.target.checked)}
                />
                <span>Published</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Page Title</label>
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) => updateCurrentField('title', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Subtitle</label>
                <input
                  type="text"
                  value={current.subtitle || ''}
                  onChange={(e) => updateCurrentField('subtitle', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">SEO Title</label>
                <input
                  type="text"
                  value={current.seoTitle || ''}
                  onChange={(e) => updateCurrentField('seoTitle', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SEO Description</label>
                <input
                  type="text"
                  value={current.seoDescription || ''}
                  onChange={(e) => updateCurrentField('seoDescription', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-[var(--border-hairline)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Section Copy Blocks
              </p>
              {Object.entries(current.sections || {}).map(([key, val]) => (
                <div key={key}>
                  <label className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                    {key}
                  </label>
                  <textarea
                    rows={val.length > 260 ? 6 : 3}
                    value={val}
                    onChange={(e) => updateSectionKey(key, e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                  />
                </div>
              ))}
            </div>

            {statusMsg && (
              <p className="text-xs font-medium text-[var(--accent-neolife)]">{statusMsg}</p>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Page Changes'}
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
