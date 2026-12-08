import { useEffect, useState } from 'react';
import { ENGLISH_STRINGS, INITIAL_LANGUAGE_OPTIONS } from '../../i18n/translations';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateStringsApi } from '../../services/apiClient';
import { getTranslationResources, saveTranslationResource } from '../../services/firestoreService';
import type { TranslationResource } from '../../types/platform';
import { AdminLayout } from './AdminLayout';

export function AdminLanguagesManager() {
  const { refreshLanguages } = useLanguage();
  const [resources, setResources] = useState<TranslationResource[]>([]);
  const [selectedCode, setSelectedCode] = useState('fr');
  const [draftStrings, setDraftStrings] = useState<Record<string, string>>({});
  const [humanReviewed, setHumanReviewed] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const list = await getTranslationResources(true).catch(() => []);
    setResources(list);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const existing = resources.find((r) => r.code === selectedCode);
    setDraftStrings(existing?.strings || {});
    setHumanReviewed(Boolean(existing?.humanReviewed));
    setEnabled(existing ? existing.enabled : true);
  }, [selectedCode, resources]);

  const handleAutoTranslate = async () => {
    setMsg(null);
    const res = await translateStringsApi(selectedCode, { ...ENGLISH_STRINGS });
    if (!res.configured) {
      setMsg('External translation API key (TRANSLATION_API_KEY) is not set in server environment. You can still enter human-reviewed translations manually below.');
      return;
    }
    setDraftStrings(res.translations);
    setHumanReviewed(false);
    setMsg('Machine translation loaded. Please review business, product, and legal terms before marking as Human Reviewed.');
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const langMeta = INITIAL_LANGUAGE_OPTIONS.find((l) => l.code === selectedCode);
      await saveTranslationResource({
        code: selectedCode,
        name: langMeta?.name || selectedCode.toUpperCase(),
        enabled,
        humanReviewed,
        strings: draftStrings,
      });
      await load();
      await refreshLanguages();
      setMsg('Language dictionary saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Multilingual & Translation Manager"
      subtitle="English is the authoritative fallback. Review machine translations for business, product, and legal copy."
    >
      <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label htmlFor="admin-lang-select" className="text-xs font-medium">
              Target Language:
            </label>
            <select
              id="admin-lang-select"
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            >
              {INITIAL_LANGUAGE_OPTIONS.filter((l) => l.code !== 'en').map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.code.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleAutoTranslate}
            className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            Fetch Auto-Translation (API)
          </button>
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>Enabled for Visitors</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={humanReviewed}
              onChange={(e) => setHumanReviewed(e.target.checked)}
            />
            <span>Human Reviewed (Verified for Business &amp; Legal Accuracy)</span>
          </label>
        </div>

        {msg && <p className="text-xs text-[var(--accent-gold)] font-medium">{msg}</p>}

        <div className="space-y-3 max-h-[420px] overflow-y-auto border-t border-[var(--border-hairline)] pt-4">
          {Object.entries(ENGLISH_STRINGS).slice(0, 18).map(([key, engVal]) => (
            <div key={key} className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center text-xs">
              <div>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">{key}</p>
                <p className="text-[var(--text-secondary)]">{engVal}</p>
              </div>
              <input
                type="text"
                value={draftStrings[key] || ''}
                onChange={(e) => setDraftStrings({ ...draftStrings, [key]: e.target.value })}
                placeholder={`Enter ${selectedCode.toUpperCase()} translation...`}
                className="w-full px-3 py-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
        >
          {saving ? 'Saving...' : 'Save Language Dictionary'}
        </button>
      </div>
    </AdminLayout>
  );
}
