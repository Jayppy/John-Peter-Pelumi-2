import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { DEFAULT_PUBLIC_SETTINGS, DEFAULT_SOCIAL_LINKS } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import { sendAdminTestEmail } from '../../services/apiClient';
import {
  getPrivateSettings,
  getPublicSettings,
  saveSiteSettings,
  uploadStorageFile,
} from '../../services/firestoreService';
import { createDocId } from '../../services/urlUtils';
import type { SiteSettings, SocialLinkItem } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminSettingsManager() {
  const { user } = useAuth();
  const { refreshPublicData } = useSiteData();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [privateSettings, setPrivateSettings] = useState<Partial<SiteSettings>>({
    emailSenderName: 'John Peter Pelumi',
    emailSenderAddress: '',
    notificationEmail: '',
  });
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [testEmailResult, setTestEmailResult] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getPublicSettings(), getPrivateSettings()]).then(([pub, priv]) => {
      setSettings(pub);
      setPrivateSettings((prev) => ({ ...prev, ...priv }));
      try {
        const parsed = JSON.parse(pub.socialLinksJson || '[]');
        if (Array.isArray(parsed) && parsed.length) {
          const isUneditedOriginalSeed =
            parsed.length === 3 &&
            parsed.every(
              (item: SocialLinkItem) =>
                ['whatsapp', 'linkedin', 'x'].includes(item.id) && !item.url
            );
          setSocialLinks(isUneditedOriginalSeed ? DEFAULT_SOCIAL_LINKS : parsed);
        }
      } catch {
        setSocialLinks(DEFAULT_SOCIAL_LINKS);
      }
    });
  }, []);

  const handlePortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPortrait(true);
    try {
      const url = await uploadStorageFile('public', 'portrait', file);
      setSettings((prev) => ({ ...prev, portraitUrl: url }));
    } finally {
      setUploadingPortrait(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await saveSiteSettings('public', {
        ...settings,
        socialLinksJson: JSON.stringify(socialLinks),
      });
      await saveSiteSettings('private', {
        emailSenderName: privateSettings.emailSenderName || 'John Peter Pelumi',
        emailSenderAddress: privateSettings.emailSenderAddress || '',
        notificationEmail: privateSettings.notificationEmail || settings.contactEmail || '',
      });
      await refreshPublicData();
      setFeedback('All site settings saved and published.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    setTestEmailResult(null);
    const target = privateSettings.notificationEmail || settings.contactEmail || user?.email || '';
    if (!target) {
      setTestEmailResult('Enter a contact/notification email first.');
      return;
    }
    const res = await sendAdminTestEmail(target);
    setTestEmailResult(`${res.status.toUpperCase()} (${res.provider}): ${res.detail}`);
  };

  return (
    <AdminLayout
      title="Platform Settings"
      subtitle="Configure brand identity, portrait, NeoLife URLs, contact & social channels, gating duration, analytics IDs, and email sender defaults."
    >
      <form onSubmit={handleSave} className="space-y-8 max-w-4xl">
        {/* Identity & Portrait */}
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Brand &amp; Portrait</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Website Title</label>
              <input
                type="text"
                value={settings.siteTitle}
                onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Professional Title / Tagline</label>
              <input
                type="text"
                value={settings.brandTagline}
                onChange={(e) => setSettings({ ...settings, brandTagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium">Owner Portrait Photograph</label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={settings.portraitUrl}
                onChange={(e) => setSettings({ ...settings, portraitUrl: e.target.value })}
                placeholder="Upload below or paste authentic portrait URL"
                className="flex-1 min-w-[220px] px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPortrait ? 'Uploading...' : 'Upload Portrait'}</span>
                <input type="file" accept="image/*" onChange={handlePortraitUpload} className="hidden" />
              </label>
            </div>
          </div>
        </section>

        {/* Contact & NeoLife / 74 Studio URLs */}
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Contact &amp; Business URLs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Business Contact Email</label>
              <input
                type="email"
                value={settings.contactEmail}
                onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                placeholder="you@yourdomain.com"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">WhatsApp Number (with country code)</label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                placeholder="+2348000000000"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Default WhatsApp Pre-filled Message</label>
            <input
              type="text"
              value={settings.whatsappMessage}
              onChange={(e) => setSettings({ ...settings, whatsappMessage: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">NeoLife Personal Shop URL</label>
              <input
                type="url"
                value={settings.neolifeShopUrl}
                onChange={(e) => setSettings({ ...settings, neolifeShopUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">NeoLife Business Registration URL</label>
              <input
                type="url"
                value={settings.neolifeRegisterUrl}
                onChange={(e) => setSettings({ ...settings, neolifeRegisterUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">74 Studio Website URL</label>
            <input
              type="url"
              value={settings.studio74Url}
              onChange={(e) => setSettings({ ...settings, studio74Url: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>
        </section>

        {/* Editable Social Links Manager */}
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Social Links Manager</h2>
            <button
              type="button"
              onClick={() =>
                setSocialLinks((prev) => [
                  ...prev,
                  {
                    id: createDocId('soc'),
                    platform: 'Instagram',
                    label: 'Instagram',
                    url: '',
                    isPlaceholder: false,
                    visible: true,
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Platform</span>
            </button>
          </div>

          <div className="space-y-3">
            {socialLinks.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.platform}
                  onChange={(e) => {
                    const copy = [...socialLinks];
                    copy[idx] = { ...item, platform: e.target.value };
                    setSocialLinks(copy);
                  }}
                  placeholder="Platform (LinkedIn, X, Substack, Instagram...)"
                  className="sm:col-span-3 px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
                <input
                  type="url"
                  value={item.url}
                  onChange={(e) => {
                    const copy = [...socialLinks];
                    copy[idx] = { ...item, url: e.target.value, isPlaceholder: !e.target.value };
                    setSocialLinks(copy);
                  }}
                  placeholder="https://..."
                  className="sm:col-span-6 px-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                />
                <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={item.visible}
                    onChange={(e) => {
                      const copy = [...socialLinks];
                      copy[idx] = { ...item, visible: e.target.checked };
                      setSocialLinks(copy);
                    }}
                  />
                  <span>Visible</span>
                </label>
                <button
                  type="button"
                  onClick={() => setSocialLinks((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 text-red-700 dark:text-red-400 p-1.5"
                  aria-label="Remove social link"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Gating, Analytics & Email Sender Settings */}
        <section className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Gating, Analytics &amp; Email Delivery</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Content Unlock Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={settings.unlockDurationDays}
                onChange={(e) =>
                  setSettings({ ...settings, unlockDurationDays: Number(e.target.value) || 30 })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">GA4 Measurement ID</label>
              <input
                type="text"
                value={settings.ga4MeasurementId}
                onChange={(e) => setSettings({ ...settings, ga4MeasurementId: e.target.value })}
                placeholder="G-XXXXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Meta Pixel ID</label>
              <input
                type="text"
                value={settings.metaPixelId}
                onChange={(e) => setSettings({ ...settings, metaPixelId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Google Ads Tag ID</label>
              <input
                type="text"
                value={settings.googleAdsId}
                onChange={(e) => setSettings({ ...settings, googleAdsId: e.target.value })}
                placeholder="AW-XXXXXXXXXX"
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-hairline)]">
            <div>
              <label className="block text-xs font-medium mb-1">Email Sender Name</label>
              <input
                type="text"
                value={privateSettings.emailSenderName || ''}
                onChange={(e) =>
                  setPrivateSettings({ ...privateSettings, emailSenderName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email Sender Address</label>
              <input
                type="email"
                value={privateSettings.emailSenderAddress || ''}
                onChange={(e) =>
                  setPrivateSettings({ ...privateSettings, emailSenderAddress: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Admin Notification Email</label>
              <input
                type="email"
                value={privateSettings.notificationEmail || ''}
                onChange={(e) =>
                  setPrivateSettings({ ...privateSettings, notificationEmail: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleTestEmail}
              className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              Test Outbound Email Provider
            </button>
            {testEmailResult && (
              <span className="text-xs font-mono text-[var(--text-secondary)]">{testEmailResult}</span>
            )}
          </div>
        </section>

        {feedback && (
          <p className="text-xs font-medium text-[var(--accent-neolife)]">{feedback}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90"
        >
          {saving ? 'Saving Settings...' : 'Save All Settings'}
        </button>
      </form>
    </AdminLayout>
  );
}
