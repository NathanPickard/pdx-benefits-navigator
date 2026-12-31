'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { mergeTranslatedChrome } from '@/lib/chromeText';
import { mergeTranslatedStrings } from '@/lib/results/translation';
import { CHROME_EN, LANGUAGES, type Chrome, type LanguageCode } from '@/lib/i18n';
import type { AnalysisOutput, IntakeData } from '@/types/program';

/** One id, so a new translation error replaces the last one. */
const TRANSLATION_ERROR_TOAST_ID = 'translation-error';

const TRANSLATION_NEEDS_KEY_MESSAGE =
  'Translation needs an Anthropic API key. Add one with the API key button at the top of the page, then choose the language again.';

const TRANSLATOR_LOAD_FAILED_MESSAGE =
  'We could not load the translator. Check your connection, then choose the language again.';

/**
 * Shows a translation error where the user is looking. The language toggle is
 * in the sticky header, so the user may be far down the page; a toast shows
 * wherever they have scrolled to. It stays until dismissed because it says
 * what to do next.
 */
function showTranslationError(message: string): void {
  toast.error(message, {
    id: TRANSLATION_ERROR_TOAST_ID,
    duration: Infinity,
    closeButton: true,
  });
}

// Languages supported by the results translation path (en/es/vi).
// Used to guard the intake-language auto-select so unsupported languages
// (ru/zh/so/ar) fall back to English rather than causing a runtime error.
const SUPPORTED_RESULT_LANGS = new Set(LANGUAGES.map((l) => l.code));

export type TranslatedBundle = { output: AnalysisOutput; chrome: Chrome };

type TranslationLang = Exclude<LanguageCode, 'en'>;

export interface ResultsTranslation {
  lang: LanguageCode;
  pendingLang: LanguageCode | null;
  translations: Partial<Record<TranslationLang, TranslatedBundle>>;
  handleLanguageChange: (next: LanguageCode) => Promise<void>;
}

/**
 * Owns the results language: the active language, cached translations, the
 * in-flight translation, and the one-time auto-select from the intake.
 */
export function useResultsTranslation(
  originalData: AnalysisOutput | null,
  intake: IntakeData | null,
  apiKey: string | null
): ResultsTranslation {
  const [lang, setLang] = useState<LanguageCode>('en');
  const [translations, setTranslations] = useState<
    Partial<Record<TranslationLang, TranslatedBundle>>
  >({});
  const [pendingLang, setPendingLang] = useState<LanguageCode | null>(null);
  // Sync <html lang> with the active results language so screen readers and
  // the browser's speech engine use the correct language for translated content.
  // Arabic is not a supported results language yet so no dir="rtl" is needed
  // here — add that when ar/fa support is added to the translation pipeline.
  // The root layout stays mounted when a link inside the app leaves this page,
  // so the cleanup puts back the English the other pages are written in.
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = 'en';
    };
  }, [lang]);

  const handleLanguageChange = useCallback(
    async (next: LanguageCode) => {
      if (next === lang || pendingLang !== null) return;

      // An earlier error is dismissed only on a path that cannot show a new
      // one straight away: the toast library removes a toast a moment after
      // `dismiss`, which would take a new error with the same id with it.
      if (next === 'en') {
        toast.dismiss(TRANSLATION_ERROR_TOAST_ID);
        setLang('en');
        return;
      }
      if (translations[next]) {
        toast.dismiss(TRANSLATION_ERROR_TOAST_ID);
        setLang(next);
        return;
      }
      if (!originalData) return;
      // 'en' returned above, so TypeScript narrows next to a translation target.
      const target: TranslationLang = next;
      if (!apiKey) {
        showTranslationError(TRANSLATION_NEEDS_KEY_MESSAGE);
        return;
      }

      toast.dismiss(TRANSLATION_ERROR_TOAST_ID);
      setPendingLang(target);
      // Until the translator's code has loaded, the only failure is the load itself.
      let describeError: (e: unknown) => string = () => TRANSLATOR_LOAD_FAILED_MESSAGE;
      try {
        const { describeTranslationError, translatePayload } = await import('@/lib/claudeBrowser');
        describeError = describeTranslationError;
        const translated = await translatePayload(
          apiKey,
          { output: originalData, chrome: CHROME_EN },
          target
        );
        if (!translated?.output || !translated?.chrome) {
          throw new Error('Translation response missing fields');
        }
        // Keep numbers, eligibility and ids from the English analysis; take
        // only translated strings. The model may drop a Chrome key or rename a
        // `{placeholder}`; fall back to English rather than render blank.
        const bundle: TranslatedBundle = {
          output: mergeTranslatedStrings(originalData, translated.output),
          chrome: mergeTranslatedChrome(CHROME_EN, translated.chrome),
        };
        setTranslations((prev) => ({ ...prev, [target]: bundle }));
        setLang(target);
      } catch (e) {
        showTranslationError(describeError(e));
      } finally {
        setPendingLang(null);
      }
    },
    [lang, pendingLang, translations, originalData, apiKey]
  );

  // Auto-select the results language from the intake's primary_language.
  // Fires once when originalData first becomes available and an API key is
  // present (so the translation pipeline can run). A ref gates it to initial
  // load only — subsequent manual toggles via handleLanguageChange win.
  // Silently skips when no API key is present (demo path) to avoid surfacing
  // a translation-requires-key error the user didn't ask for.
  const autoSelectFiredRef = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (autoSelectFiredRef.current || !originalData || !intake || !apiKey) return;
    autoSelectFiredRef.current = true;
    const intakeLang = intake.primary_language;
    if (intakeLang !== 'en' && SUPPORTED_RESULT_LANGS.has(intakeLang as LanguageCode)) {
      // handleLanguageChange fetches the translation and then calls setLang.
      void handleLanguageChange(intakeLang as LanguageCode);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originalData, intake, apiKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return { lang, pendingLang, translations, handleLanguageChange };
}
