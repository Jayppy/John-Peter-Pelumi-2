import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { SafeImage } from '../../components/SafeImage';
import { EmptyState, NotificationMessage } from '../../components/ui/FeedbackStates';
import { STUDIO74_SERVICES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  deleteDocumentById,
  getProjects,
  saveProject,
  uploadStorageFile,
  validatePublicImageFile,
  validatePublicVideoFile,
} from '../../services/firestoreService';
import { createDocId, sanitizeExternalUrl } from '../../services/urlUtils';
import type { CreativeProject } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

const EMPTY_PROJECT: Omit<CreativeProject, 'createdAt' | 'updatedAt'> = {
  id: '',
  title: '',
  category: STUDIO74_SERVICES[2], // '3D music videos'
  clientName: '',
  description: '',
  thumbnailUrl: '',
  videoPreviewUrl: '',
  externalUrl: '',
  displayOrder: 1,
  featured: true,
  published: true,
};

export function AdminProjectsManager() {
  const { refreshPublicData } = useSiteData();
  const [projects, setProjects] = useState<CreativeProject[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [editing, setEditing] = useState<Omit<CreativeProject, 'createdAt' | 'updatedAt'> | null>(
    null
  );
  const [isNew, setIsNew] = useState(false);
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CreativeProject | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);

  const load = async () => {
    setLoadingList(true);
    try {
      const list = await getProjects(true);
      setProjects(list);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to load 74 Studio projects.',
      });
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const featuredPublishedCount = projects.filter((p) => p.published && p.featured).length;

  const openEditor = (
    proj: Omit<CreativeProject, 'createdAt' | 'updatedAt'>,
    creatingNew: boolean
  ) => {
    const isStandardCategory = STUDIO74_SERVICES.some(
      (s) => s.toLowerCase() === (proj.category || '').toLowerCase()
    );
    setCustomCategoryMode(!isStandardCategory && Boolean(proj.category));
    setIsNew(creatingNew);
    setEditing({
      ...proj,
      clientName: proj.clientName || '',
      description: proj.description || '',
      thumbnailUrl: proj.thumbnailUrl || '',
      videoPreviewUrl: proj.videoPreviewUrl || '',
      externalUrl: proj.externalUrl || '',
      featured: Boolean(proj.featured),
      published: Boolean(proj.published),
    });
    setFeedback(null);
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const validationError = validatePublicImageFile(file);
    if (validationError) {
      setFeedback({ tone: 'error', text: validationError });
      return;
    }

    setUploadingImage(true);
    setFeedback(null);
    try {
      const url = await uploadStorageFile('public', 'projects', file);
      setEditing((prev) => (prev ? { ...prev, thumbnailUrl: url } : null));
      setFeedback({
        tone: 'success',
        text: `Cover image "${file.name}" uploaded. Save project to publish changes.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Thumbnail upload failed.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const validationError = validatePublicVideoFile(file);
    if (validationError) {
      setFeedback({ tone: 'error', text: validationError });
      return;
    }

    setUploadingVideo(true);
    setFeedback(null);
    try {
      const url = await uploadStorageFile('public', 'projects/videos', file);
      setEditing((prev) => (prev ? { ...prev, videoPreviewUrl: url } : null));
      setFeedback({
        tone: 'success',
        text: `Video preview "${file.name}" uploaded. Save project to apply.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Video preview upload failed.',
      });
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    if (!editing.title.trim()) {
      setFeedback({ tone: 'error', text: 'Project title is required.' });
      return;
    }
    if (!editing.category.trim()) {
      setFeedback({ tone: 'error', text: 'Please assign a service category.' });
      return;
    }
    if (editing.thumbnailUrl.trim() && !sanitizeExternalUrl(editing.thumbnailUrl)) {
      setFeedback({
        tone: 'error',
        text: 'Thumbnail URL must begin with https:// or http:// (or upload a file).',
      });
      return;
    }
    if (editing.videoPreviewUrl?.trim() && !sanitizeExternalUrl(editing.videoPreviewUrl)) {
      setFeedback({
        tone: 'error',
        text: 'Video preview URL must begin with https:// or http:// (or upload a video).',
      });
      return;
    }
    if (editing.externalUrl.trim() && !sanitizeExternalUrl(editing.externalUrl)) {
      setFeedback({
        tone: 'error',
        text: 'External project link must be a valid https:// or http:// URL (or leave blank).',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await saveProject(
        {
          ...editing,
          externalUrl: editing.externalUrl.trim(),
          videoPreviewUrl: (editing.videoPreviewUrl || '').trim(),
          thumbnailUrl: editing.thumbnailUrl.trim(),
          clientName: (editing.clientName || '').trim(),
        },
        isNew
      );
      await load();
      await refreshPublicData();
      setEditing(null);
      setFeedback({
        tone: 'success',
        text: isNew ? '74 Studio project created.' : '74 Studio project updated.',
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to save project.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOrderSwap = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;

    const current = projects[index];
    const reordered = [...projects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setBusyId(current.id);
    setFeedback(null);
    try {
      await Promise.all(
        reordered
          .map((proj, idx) => ({ proj, nextOrder: idx + 1 }))
          .filter(({ proj, nextOrder }) => proj.displayOrder !== nextOrder)
          .map(({ proj, nextOrder }) => saveProject({ ...proj, displayOrder: nextOrder }, false))
      );
      await load();
      await refreshPublicData();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to reorder projects.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (proj: CreativeProject) => {
    setBusyId(proj.id);
    setFeedback(null);
    try {
      await saveProject({ ...proj, featured: !proj.featured }, false);
      await load();
      await refreshPublicData();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to update featured state.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePublished = async (proj: CreativeProject) => {
    setBusyId(proj.id);
    setFeedback(null);
    try {
      await saveProject({ ...proj, published: !proj.published }, false);
      await load();
      await refreshPublicData();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Unable to update publication status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title="74 Studio Creative Portfolio"
      subtitle="Manage creative showcase projects, thumbnails, video previews, categories, featuring, and display order."
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">
            Featured slots active:{' '}
            <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {Math.min(featuredPublishedCount, 3)} / 3
            </span>{' '}
            (the top 3 published featured items sorted by Display Order appear on the homepage and
            featured portfolio strip).
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openEditor(
              {
                ...EMPTY_PROJECT,
                id: createDocId('proj'),
                displayOrder: projects.length + 1,
              },
              true
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add 74 Studio Project</span>
        </button>
      </div>

      {featuredPublishedCount > 3 && (
        <NotificationMessage
          tone="warning"
          title="More than 3 projects marked Featured"
          message={`${featuredPublishedCount} published projects are marked Featured. Only the first 3 by Display Order will appear in the 3-slot homepage showcase.`}
        />
      )}

      {feedback && <NotificationMessage tone={feedback.tone} message={feedback.text} />}

      {editing && (
        <form
          onSubmit={handleSave}
          noValidate
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-display text-xl font-semibold">
              {isNew ? 'Add 74 Studio Project' : `Edit Project: ${editing.title}`}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs underline underline-offset-2 text-[var(--text-secondary)]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="proj-title" className="block text-xs font-medium mb-1">
                Project Title *
              </label>
              <input
                id="proj-title"
                type="text"
                required
                maxLength={140}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="Authorized project title"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>

            <div>
              <label htmlFor="proj-client" className="block text-xs font-medium mb-1">
                Client or Artist Name (Optional)
              </label>
              <input
                id="proj-client"
                type="text"
                maxLength={120}
                value={editing.clientName || ''}
                onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
                placeholder="Leave blank if confidential"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>

            <div>
              <label htmlFor="proj-order" className="block text-xs font-medium mb-1">
                Display Order
              </label>
              <input
                id="proj-order"
                type="number"
                min={1}
                value={editing.displayOrder}
                onChange={(e) =>
                  setEditing({ ...editing, displayOrder: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="proj-cat" className="block text-xs font-medium mb-1">
                Service Category *
              </label>
              {!customCategoryMode ? (
                <div className="space-y-2">
                  <select
                    id="proj-cat"
                    value={
                      STUDIO74_SERVICES.find(
                        (s) => s.toLowerCase() === editing.category.toLowerCase()
                      ) || ''
                    }
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setCustomCategoryMode(true);
                        setEditing({ ...editing, category: '' });
                      } else {
                        setEditing({ ...editing, category: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                  >
                    {STUDIO74_SERVICES.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                    <option value="__custom__">Other custom category...</option>
                  </select>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="proj-cat"
                    type="text"
                    required
                    maxLength={80}
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    placeholder="Custom 74 Studio discipline"
                    className="flex-1 px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCategoryMode(false);
                      setEditing({ ...editing, category: STUDIO74_SERVICES[0] });
                    }}
                    className="px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  >
                    Use Preset
                  </button>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="proj-ext" className="block text-xs font-medium mb-1">
                External Project Link (Optional)
              </label>
              <input
                id="proj-ext"
                type="url"
                maxLength={500}
                value={editing.externalUrl}
                onChange={(e) => setEditing({ ...editing, externalUrl: e.target.value })}
                placeholder="https://74-studio.com/... (leave blank if none)"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-xs font-medium mb-1">
              Short Project Description
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              maxLength={1200}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Concise summary of creative scope, visual direction, and deliverables."
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          {/* Thumbnail Image & Video Preview Uploads */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="proj-thumb" className="text-xs font-medium">
                  Thumbnail / Cover Image (JPEG, PNG, WebP, GIF · max 10 MB)
                </label>
                {editing.thumbnailUrl && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, thumbnailUrl: '' })}
                    className="inline-flex items-center gap-1 text-xs text-red-700 dark:text-red-400 hover:underline"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  id="proj-thumb"
                  type="url"
                  maxLength={500}
                  value={editing.thumbnailUrl}
                  onChange={(e) => setEditing({ ...editing, thumbnailUrl: e.target.value })}
                  placeholder="https://... or upload image"
                  className="flex-1 px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] cursor-pointer hover:border-[var(--accent-gold)] whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingImage}
                    onChange={handleThumbUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {editing.thumbnailUrl && (
                <div className="aspect-[16/9] max-h-40 overflow-hidden border border-[var(--border-hairline)] bg-[#0A1324]">
                  <SafeImage
                    src={editing.thumbnailUrl}
                    alt={editing.title || 'Cover preview'}
                    fallbackLabel="Cover preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="proj-video" className="text-xs font-medium">
                  Video Preview (Optional · MP4, WebM, MOV · max 10 MB)
                </label>
                {editing.videoPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, videoPreviewUrl: '' })}
                    className="inline-flex items-center gap-1 text-xs text-red-700 dark:text-red-400 hover:underline"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  id="proj-video"
                  type="url"
                  maxLength={500}
                  value={editing.videoPreviewUrl || ''}
                  onChange={(e) => setEditing({ ...editing, videoPreviewUrl: e.target.value })}
                  placeholder="https://... or upload MP4/WebM clip"
                  className="flex-1 px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-elevated)] cursor-pointer hover:border-[var(--accent-gold)] whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingVideo ? 'Uploading...' : 'Upload Video'}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    disabled={uploadingVideo}
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {sanitizeExternalUrl(editing.videoPreviewUrl) && (
                <div className="aspect-[16/9] max-h-40 overflow-hidden border border-[var(--border-hairline)] bg-black">
                  <video
                    src={sanitizeExternalUrl(editing.videoPreviewUrl)}
                    controls
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              <span>Featured on Homepage &amp; Showcase (3 slots)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published (visible publicly)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || uploadingImage || uploadingVideo}
              className="px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {saving ? 'Saving Project...' : 'Save Project'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2.5 text-xs border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Projects Table */}
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        {loadingList ? (
          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
            Loading 74 Studio projects...
          </p>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No 74 Studio Projects Added Yet"
            description="Public portfolio pages currently display clean empty states without fabricated work. Add up to three featured projects—plus additional discipline works—when ready."
            className="border-none"
          />
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                <th className="p-3 font-medium">Order</th>
                <th className="p-3 font-medium">Project</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Featured</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p, index) => {
                const safeExt = sanitizeExternalUrl(p.externalUrl);
                const isBusy = busyId === p.id;
                return (
                  <tr
                    key={p.id}
                    className="border-b border-[var(--border-hairline)] last:border-none"
                  >
                    <td className="p-3 font-mono tabular-nums">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="w-5 text-center">{p.displayOrder}</span>
                        <button
                          type="button"
                          disabled={index === 0 || isBusy}
                          aria-label={`Move ${p.title} up`}
                          onClick={() => handleOrderSwap(index, -1)}
                          className="p-1 border border-[var(--border-hairline)] disabled:opacity-35 hover:border-[var(--accent-gold)]"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={index === projects.length - 1 || isBusy}
                          aria-label={`Move ${p.title} down`}
                          onClick={() => handleOrderSwap(index, 1)}
                          className="p-1 border border-[var(--border-hairline)] disabled:opacity-35 hover:border-[var(--accent-gold)]"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </td>

                    <td className="p-3">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <div className="w-12 h-9 shrink-0 overflow-hidden border border-[var(--border-hairline)] bg-[#0A1324]">
                          <SafeImage
                            src={p.thumbnailUrl}
                            alt={p.title}
                            fallbackLabel=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)] truncate">
                            {p.title}
                          </p>
                          {p.clientName && (
                            <p className="text-[var(--text-muted)] truncate">
                              Client / Artist: {p.clientName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="p-3 whitespace-nowrap">{p.category}</td>

                    <td className="p-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleFeatured(p)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-xs transition-colors whitespace-nowrap ${
                          p.featured
                            ? 'border-[var(--accent-gold)] text-[var(--accent-gold)] bg-[var(--bg-surface)]'
                            : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Star
                          className={`w-3 h-3 ${p.featured ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{p.featured ? 'Featured' : 'Standard'}</span>
                      </button>
                    </td>

                    <td className="p-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePublished(p)}
                        className="underline underline-offset-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                      >
                        {p.published ? 'Published' : 'Draft'}
                      </button>
                    </td>

                    <td className="p-3 text-right whitespace-nowrap space-x-3">
                      {safeExt && (
                        <a
                          href={safeExt}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open external link for ${p.title}`}
                          className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditor(p, false)}
                        className="underline underline-offset-2"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${p.title}`}
                        onClick={() => setDeleteTarget(p)}
                        className="text-red-700 dark:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete 74 Studio Project"
        description={`Remove "${deleteTarget?.title}" permanently from the portfolio?`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteDocumentById('projects', deleteTarget.id);
            setDeleteTarget(null);
            await load();
            await refreshPublicData();
            setFeedback({ tone: 'success', text: 'Project deleted.' });
          } catch (err) {
            setDeleteTarget(null);
            setFeedback({
              tone: 'error',
              text: err instanceof Error ? err.message : 'Unable to delete project.',
            });
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
