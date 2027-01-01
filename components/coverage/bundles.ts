import { COVERAGE_STRINGS_EN, type CoverageStrings } from '@/lib/coverage';
import { COVERAGE_STRINGS_ES } from '@/lib/coverage/strings.es';
import { COVERAGE_STRINGS_VI } from '@/lib/coverage/strings.vi';
import { LANGUAGES, type LanguageCode } from '@/lib/i18n';

import { COVERAGE_COPY, type CoverageCopy } from './copy';
import { COVERAGE_COPY_ES } from './copy.es';
import { COVERAGE_COPY_VI } from './copy.vi';

/**
 * The fixed, pre-written wording of the check in one language: the rules
 * bundle (`lib/coverage/strings.ts`) and the screens' own words (`copy.ts`).
 * Nothing here is fetched or generated: a language is on the page only if its
 * two files are in the build.
 */
interface BundleSource {
  strings: CoverageStrings;
  copy: CoverageCopy;
}

/**
 * One entry per language the check can run in. To add a language, import its
 * two files and add one line here; the switch on the page then offers it.
 * `__tests__/language.test.ts` holds every entry to the English keys.
 */
const ENGLISH: BundleSource = { strings: COVERAGE_STRINGS_EN, copy: COVERAGE_COPY };

export const COVERAGE_BUNDLES: Partial<Record<LanguageCode, BundleSource>> = {
  en: ENGLISH,
  es: { strings: COVERAGE_STRINGS_ES, copy: COVERAGE_COPY_ES },
  vi: { strings: COVERAGE_STRINGS_VI, copy: COVERAGE_COPY_VI },
};

export interface CoverageBundle extends BundleSource {
  /** The language the wording is in. English when the language asked for has no bundle. */
  language: LanguageCode;
  /** BCP 47 tag for dates on the page. Numbers and dollar amounts are written the US way in every language. */
  locale: string;
}

/** One bundle object per registered entry, so a screen that depends on the bundle is not rebuilt on every render. */
const built = new WeakMap<BundleSource, CoverageBundle>();

function bundleOf(language: LanguageCode, source: BundleSource): CoverageBundle {
  const known = built.get(source);
  if (known && known.language === language) return known;
  const bundle = { language, locale: source.strings.locale, strings: source.strings, copy: source.copy };
  built.set(source, bundle);
  return bundle;
}

/** What the papers are always written in, and what every helper uses when no bundle is passed. */
export const ENGLISH_BUNDLE: CoverageBundle = bundleOf('en', ENGLISH);

/** The wording for a language, or English when that language has no bundle. */
export function coverageBundle(language: LanguageCode): CoverageBundle {
  const source = COVERAGE_BUNDLES[language];
  return source ? bundleOf(language, source) : ENGLISH_BUNDLE;
}

/** The languages the switch offers, in the site's order. */
export function coverageLanguages(): LanguageCode[] {
  return LANGUAGES.map((language) => language.code).filter((code) => COVERAGE_BUNDLES[code] !== undefined);
}
