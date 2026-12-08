import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { DEFAULT_CATEGORIES } from '../../config/defaults';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  deleteDocumentById,
  getProductCategories,
  getProducts,
  saveProduct,
  uploadStorageFile,
} from '../../services/firestoreService';
import { createDocId, slugify } from '../../services/urlUtils';
import type { AvailabilityStatus, Product, ProductCategory } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

const EMPTY_PRODUCT: Omit<Product, 'createdAt' | 'updatedAt'> = {
  id: '',
  name: '',
  slug: '',
  categoryId: 'health-wellness',
  categoryName: 'Health & Wellness',
  description: '',
  specifications: '',
  priceNgn: null,
  referenceCurrency: 'NGN',
  images: [],
  shopUrl: '',
  availability: 'available',
  featured: false,
  published: true,
};

export function AdminProductsManager() {
  const { refreshPublicData } = useSiteData();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>(DEFAULT_CATEGORIES);
  const [editing, setEditing] = useState<Omit<Product, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = async () => {
    const [p, c] = await Promise.all([
      getProducts(true).catch(() => []),
      getProductCategories(true).catch(() => DEFAULT_CATEGORIES),
    ]);
    setProducts(p);
    setCategories(c);
  };

  useEffect(() => {
    load();
  }, []);

  const startCreate = () => {
    setIsNew(true);
    setEditing({ ...EMPTY_PRODUCT, id: createDocId('prod') });
    setFeedback(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const url = await uploadStorageFile('public', 'products', file);
      setEditing({ ...editing, images: [...(editing.images || []), url] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const cat = categories.find((c) => c.id === editing.categoryId);
      await saveProduct(
        {
          ...editing,
          slug: editing.slug || slugify(editing.name),
          categoryName: cat?.name || editing.categoryName,
        },
        isNew
      );
      await load();
      await refreshPublicData();
      setEditing(null);
      setFeedback('Product saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteDocumentById('products', deleteTarget.id);
    setDeleteTarget(null);
    await load();
    await refreshPublicData();
  };

  return (
    <AdminLayout
      title="NeoLife Product Catalogue"
      subtitle="Add authorized products, NGN reference prices, images, and NeoLife shop redirects."
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[var(--text-secondary)]">
          Only add authorized NeoLife products and factual descriptions without medical treatment claims.
        </p>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[var(--accent-neolife)] text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {feedback && (
        <p className="text-xs font-medium text-[var(--accent-neolife)]">{feedback}</p>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-display text-xl font-semibold">
              {isNew ? 'New Product' : `Edit: ${editing.name}`}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs underline">
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: isNew ? slugify(e.target.value) : editing.slug,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">URL Slug *</label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={editing.categoryId}
                onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reference Price (NGN ₦)</label>
              <input
                type="number"
                min={0}
                value={editing.priceNgn ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    priceNgn: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Leave blank if pending"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Availability</label>
              <select
                value={editing.availability}
                onChange={(e) =>
                  setEditing({ ...editing, availability: e.target.value as AvailabilityStatus })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                <option value="available">Available</option>
                <option value="out_of_stock">Out of Stock</option>
                <option value="placeholder">Pending Store Link</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Product-Specific NeoLife Shop URL</label>
            <input
              type="url"
              value={editing.shopUrl}
              onChange={(e) => setEditing({ ...editing, shopUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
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

          <div>
            <label className="block text-xs font-medium mb-1">Specifications (Optional)</label>
            <textarea
              rows={2}
              value={editing.specifications || ''}
              onChange={(e) => setEditing({ ...editing, specifications: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium">Product Images</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              <span className="text-xs text-[var(--text-muted)]">
                {editing.images.length} image(s) attached
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              <span>Featured on Homepage</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.published}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
              />
              <span>Published</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-medium bg-[var(--accent-neolife)] text-white"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </form>
      )}

      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-x-auto">
        {products.length > 0 ? (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-[var(--text-muted)]">
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium text-right">NGN Price</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[var(--border-hairline)] last:border-none">
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3">{p.categoryName}</td>
                  <td className="p-3 text-right font-mono tabular-nums">
                    {p.priceNgn !== null ? `₦${p.priceNgn.toLocaleString()}` : 'Pending'}
                  </td>
                  <td className="p-3">{p.published ? 'Published' : 'Draft'}</td>
                  <td className="p-3 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing(p);
                      }}
                      className="underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="text-red-700 dark:text-red-400 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-8 text-center text-xs text-[var(--text-muted)]">
            No NeoLife products added yet. Click “Add Product” above to create your first listing.
          </p>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        description={`Remove "${deleteTarget?.name}" permanently from the product catalogue?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
