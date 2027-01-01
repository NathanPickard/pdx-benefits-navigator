import { LANGUAGES, type LanguageCode } from '@/lib/i18n';

import { COVERAGE_COPY } from './copy';

/** The query parameter that carries the language of the check: `/keep-coverage?lang=es`. */
export const LANGUAGE_PARAM = 'lang';

/** The language a `?lang=` value names. Anything else, or no value, is English. */
export function languageFromParam(value: string | null | undefined): LanguageCode {
  return LANGUAGES.find((language) => language.code === value)?.code ?? 'en';
}

/** The address of the check in one language. English has no parameter, so the plain address stays the canonical one. */
export function coverageCheckHref(language: LanguageCode = 'en'): string {
  return language === 'en' ? COVERAGE_COPY.path : `${COVERAGE_COPY.path}?${LANGUAGE_PARAM}=${language}`;
}

/**
 * The same address with the language set, keeping every other parameter and
 * the fragment. `search` and `hash` are as `window.location` gives them.
 */
export function withLanguage(pathname: string, search: string, hash: string, language: LanguageCode): string {
  const params = new URLSearchParams(search);
  if (language === 'en') params.delete(LANGUAGE_PARAM);
  else params.set(LANGUAGE_PARAM, language);
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}${hash}`;
}
