import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ENGLISH_STRINGS, INITIAL_LANGUAGE_OPTIONS, type TranslationKey } from '../i18n/translations';
import { translateStringsApi } from '../services/apiClient';
import { getTranslationResources } from '../services/firestoreService';
import type { TranslationResource } from '../types/platform';

interface LanguageContextValue {
  language: string;
  setLanguage: (code: string) => void;
  availableLanguages: { code: string; name: string; humanReviewed: boolean }[];
  t: (key: TranslationKey) => string;
  isFallbackActive: boolean;
  translationStatusNote: string;
  refreshLanguages: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function detectBrowserLanguage(): string {
  if (typeof navigator === 'undefined') return 'en';
  const raw = navigator.language || 'en';
  return raw.split('-')[0].toLowerCase();
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [resources, setResources] = useState<TranslationResource[]>([]);
  const [dynamicTranslations, setDynamicTranslations] = useState<Record<string, Record<string, string>>>({});
  const [translationStatusNote, setTranslationStatusNote] = useState<string>('');
  const [language, setLanguageState] = useState<string>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = localStorage.getItem('jpp_lang');
    if (saved) return saved;
    const browserLang = detectBrowserLanguage();
    const known = INITIAL_LANGUAGE_OPTIONS.some((l) => l.code === browserLang);
    return known ? browserLang : 'en';
  });

  const refreshLanguages = useCallback(async () => {
    try {
      const list = await getTranslationResources(false);
      setResources(list);
    } catch {
      setResources([]);
    }
  }, []);

  useEffect(() => {
    refreshLanguages();
  }, [refreshLanguages]);

  useEffect(() => {
    document.documentElement.lang = language || 'en';
    if (language === 'en') {
      setTranslationStatusNote('');
      return;
    }

    const stored = resources.find((r) => r.code === language);
    if (stored && Object.keys(stored.strings || {}).length > 0) {
      setTranslationStatusNote(
        stored.humanReviewed
          ? ''
          : 'Machine-translated interface; English remains authoritative for legal and product disclosures.'
      );
      return;
    }

    if (dynamicTranslations[language]) return;

    let cancelled = false;
    translateStringsApi(language, { ...ENGLISH_STRINGS })
      .then((res) => {
        if (cancelled) return;
        if (res.configured && Object.keys(res.translations).length > 0) {
          setDynamicTranslations((prev) => ({ ...prev, [language]: res.translations }));
          setTranslationStatusNote(
            'Automatic translation active. English remains fallback for unreviewed sections.'
          );
        } else {
          setTranslationStatusNote(
            `Translation provider not configured for "${language.toUpperCase()}". Displaying English fallback.`
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTranslationStatusNote(
            `Translation service unavailable for "${language.toUpperCase()}". Displaying English fallback.`
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [language, resources, dynamicTranslations]);

  const setLanguage = (code: string) => {
    const normalized = code.toLowerCase();
    setLanguageState(normalized);
    try {
      localStorage.setItem('jpp_lang', normalized);
    } catch {
      // ignore
    }
  };

  const availableLanguages = useMemo(() => {
    const map = new Map<string, { code: string; name: string; humanReviewed: boolean }>();
    map.set('en', { code: 'en', name: 'English', humanReviewed: true });
    for (const r of resources) {
      map.set(r.code, { code: r.code, name: r.name, humanReviewed: Boolean(r.humanReviewed) });
    }
    for (const opt of INITIAL_LANGUAGE_OPTIONS) {
      if (!map.has(opt.code)) {
        map.set(opt.code, { code: opt.code, name: opt.name, humanReviewed: opt.code === 'en' });
      }
    }
    return Array.from(map.values());
  }, [resources]);

  const t = useCallback(
    (key: TranslationKey): string => {
      if (language === 'en') return ENGLISH_STRINGS[key];
      const stored = resources.find((r) => r.code === language)?.strings;
      if (stored && stored[key]) return stored[key];
      const dyn = dynamicTranslations[language];
      if (dyn && dyn[key]) return dyn[key];
      return ENGLISH_STRINGS[key];
    },
    [language, resources, dynamicTranslations]
  );

  const isFallbackActive =
    language !== 'en' &&
    !resources.some((r) => r.code === language && Object.keys(r.strings || {}).length > 0) &&
    !dynamicTranslations[language];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        availableLanguages,
        t,
        isFallbackActive,
        translationStatusNote,
        refreshLanguages,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
