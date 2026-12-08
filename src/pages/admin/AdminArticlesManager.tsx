import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Edit3, Eye, FileText, Plus, Star, Trash2, Upload } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sealContentAdmin, unsealProtectedContent } from '../../services/apiClient';
import {
  deleteDocumentById,
  getArticles,
  saveArticle,
  uploadStorageFile,
} from '../../services/firestoreService';
import { createDocId, slugify } from '../../services/urlUtils';
import type { Article } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

const CATEGORIES = [
  'Freelancing & Digital Skills',
  'AI Tools & Technology',
  'Entrepreneurship',
  'Network Marketing & Business Development',
  'Leadership & Personal Development',
  'Student Opportunities & Career Development',
] as const;

export function AdminArticlesManager() {
  const { refreshPublicData } = useSiteData();
  const [articles, setArticles] = useState<Article[]>([]);
  const [editing, setEditing] = useState<Omit<Article, 'createdAt' | 'updatedAt'> | null>(null);
  const [bodyDraft, setBodyDraft] = useState('');
  const [attachmentUrlDraft, setAttachmentUrlDraft] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = async () => {
    const list = await getArticles(true).catch(() => []);
    setArticles(list);
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const totalPublished = articles.filter((a) => a.published).length;
    const drafts = articles.filter((a) => !a.published).length;
    const featured = articles.filter((a) => a.featured && a.published).length;
    return { total: articles.length, totalPublished, drafts, featured };
  }, [articles]);

  const openEdit = async (article: Article) => {
    setErrorMsg(null);
    setIsNew(false);
    setPreviewing(false);
    setEditing(article);
    const body = article.sealedContent
      ? await unsealProtectedContent(article.sealedContent, true).catch(() => '')
      : '';
    const att = article.sealedAttachmentUrl
      ? await unsealProtectedContent(article.sealedAttachmentUrl, true).catch(() => '')
      : '';
    setBodyDraft(body);
    setAttachmentUrlDraft(att);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const sealedContent = bodyDraft ? await sealContentAdmin(bodyDraft) : '';
      const sealedAttachmentUrl = attachmentUrlDraft
        ? await sealContentAdmin(attachmentUrlDraft)
        : '';
      await saveArticle(
        {
          ...editing,
          slug: editing.slug || slugify(editing.title),
          sealedContent,
          sealedAttachmentUrl,
        },
        isNew
      );
      await load();
      await refreshPublicData();
      setEditing(null);
      setPreviewing(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  };

  const applyFormatting = (snippet: string) => {
    setBodyDraft((prev) => `${prev}${prev ? '\n\n' : ''}${snippet}`);
  };

  return (
    <AdminLayout
      title="Content &amp; Blog Studio"
      subtitle="Manage editorial articles, 30-day email gating, SEO metadata, and publishing status."
    >
      {/* Content Dashboard KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Articles', value: stats.total },
          { label: 'Published Articles', value: stats.totalPublished },
          { label: 'Drafts', value: stats.drafts },
          { label: 'Featured Essays', value: stats.featured },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs text-[var(--text-muted)]">{kpi.label}</p>
            <p className="text-2xl font-mono font-semibold tabular-nums mt-1 text-[var(--text-primary)]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">Articles Library</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Draft articles are automatically hidden from public blogs and sitemaps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setIsNew(true);
            setPreviewing(false);
            setBodyDraft('');
            setAttachmentUrlDraft('');
            setEditing({
              id: createDocId('art'),
              title: '',
              slug: '',
              summary: '',
              coverImage: '',
              publicExcerpt: '',
              category: 'Freelancing & Digital Skills',
              author: 'John Peter Pelumi',
              publishedAt: new Date().toISOString().slice(0, 10),
              seoTitle: '',
              seoDescription: '',
              attachmentName: '',
              isGated: true,
              featured: false,
              published: false,
            });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>New Article</span>
        </button>
      </div>

      {errorMsg && (
        <div className="border border-[var(--status-error-border)] bg-[var(--status-error-bg)] p-4 text-xs text-[var(--status-error-text)]">
          {errorMsg}
        </div>
      )}

      {editing && (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
            <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {isNew ? 'Create New Article' : `Editing: ${editing.title || 'Untitled'}`}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewing(!previewing)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{previewing ? 'Edit Form' : 'Preview'}</span>
              </button>
            </div>
          </div>

          {previewing ? (
            <div className="space-y-6 max-w-3xl mx-auto py-6">
              <div className="text-xs text-[var(--text-muted)] space-x-2">
                <span>{editing.category}</span>
                <span>·</span>
                <span>By {editing.author}</span>
                <span>·</span>
                <span>{editing.publishedAt || 'Draft'}</span>
              </div>
              <h1 className="font-display text-4xl font-semibold text-[var(--text-primary)]">
                {editing.title || 'Untitled Article'}
              </h1>
              <p className="text-lg text-[var(--text-secondary)]">{editing.summary}</p>
              <div className="border-t border-[var(--border-hairline)] pt-6 whitespace-pre-line text-base leading-relaxed">
                {bodyDraft || '(No body content entered yet.)'}
              </div>
              <button
                type="button"
                onClick={() => setPreviewing(false)}
                className="px-4 py-2 text-xs border border-[var(--border-hairline)]"
              >
                Return to Editor
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">
                    Article Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        title: e.target.value,
                        slug: isNew ? slugify(e.target.value) : editing.slug,
                      })
                    }
                    className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Category</label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Author</label>
                  <input
                    type="text"
                    value={editing.author}
                    onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Publication Date</label>
                  <input
                    type="date"
                    value={editing.publishedAt || ''}
                    onChange={(e) => setEditing({ ...editing, publishedAt: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Summary / Description *</label>
                <textarea
                  rows={2}
                  required
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">
                  Public Teaser Excerpt (Shown to Visitors Before Email Unlock)
                </label>
                <textarea
                  rows={2}
                  value={editing.publicExcerpt || ''}
                  onChange={(e) => setEditing({ ...editing, publicExcerpt: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Main Content (Sealed Behind Email Gate when Gated)
                  </label>
                  <div className="flex gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => applyFormatting('## Section Heading')}
                      className="px-2.5 py-1 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      + Heading
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatting('· Key takeaway point')}
                      className="px-2.5 py-1 border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      + Bullet
                    </button>
                  </div>
                </div>
                <textarea
                  rows={10}
                  value={bodyDraft}
                  onChange={(e) => setBodyDraft(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Cover Image</label>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer hover:bg-[var(--bg-canvas)]">
                    <Upload className="w-3.5 h-3.5" />
                    <span className="truncate">{editing.coverImage ? 'Cover Image Set' : 'Upload Cover Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadStorageFile('public', 'articles', f);
                        setEditing({ ...editing, coverImage: url });
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">Companion Attachment</label>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer hover:bg-[var(--bg-canvas)]">
                    <Upload className="w-3.5 h-3.5" />
                    <span className="truncate">{editing.attachmentName || 'Upload PDF / Work File'}</span>
                    <input
                      type="file"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadStorageFile('gated', 'article-attachments', f);
                        setAttachmentUrlDraft(url);
                        setEditing({ ...editing, attachmentName: f.name });
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">SEO Title</label>
                  <input
                    type="text"
                    value={editing.seoTitle || ''}
                    onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1 text-[var(--text-secondary)]">SEO Description</label>
                  <input
                    type="text"
                    value={editing.seoDescription || ''}
                    onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-xs pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isGated}
                    onChange={(e) => setEditing({ ...editing, isGated: e.target.checked })}
                  />
                  <span>Require Email Unlock (30-day access)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  <span>Featured Essay</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                  />
                  <span>Published (Visible publicly)</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-hairline)]">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Sealing & Saving...' : 'Save Article'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Articles Management Table */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        {articles.length > 0 ? (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                <th className="p-3.5 font-medium">Title</th>
                <th className="p-3.5 font-medium">Category</th>
                <th className="p-3.5 font-medium">Access</th>
                <th className="p-3.5 font-medium">Status</th>
                <th className="p-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id} className="border-b border-[var(--border-hairline)] last:border-none hover:bg-[var(--bg-surface)]">
                  <td className="p-3.5 font-medium text-[var(--text-primary)]">
                    <div className="flex items-center gap-2">
                      {a.featured && <Star className="w-3 h-3 text-[var(--accent-gold)] fill-[var(--accent-gold)] shrink-0" />}
                      <span>{a.title}</span>
                    </div>
                  </td>
                  <td className="p-3.5 text-[var(--text-secondary)]">{a.category}</td>
                  <td className="p-3.5 text-[var(--text-secondary)]">{a.isGated ? 'Email Gated' : 'Open'}</td>
                  <td className="p-3.5 font-medium">
                    {a.published ? (
                      <span className="text-[var(--status-success-text)]">Published</span>
                    ) : (
                      <span className="text-[var(--text-muted)]">Draft</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(a)}
                      className="font-medium underline underline-offset-2 text-[var(--text-primary)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(a)}
                      className="text-red-700 dark:text-red-400 hover:opacity-80"
                      aria-label={`Delete ${a.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
            <p className="text-xs text-[var(--text-secondary)]">No articles created yet.</p>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Article"
        description={`Are you sure you want to delete "${deleteTarget?.title}" permanently?`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteDocumentById('articles', deleteTarget.id);
          setDeleteTarget(null);
          await load();
          await refreshPublicData();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
