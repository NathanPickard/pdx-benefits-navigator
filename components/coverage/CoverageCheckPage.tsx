'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { SiteFooter } from '@/components/brand/SiteFooter';
import type { LanguageCode } from '@/lib/i18n';

import { coverageBundle } from './bundles';
import { CoverageCheck } from './CoverageCheck';
import { LANGUAGE_PARAM, languageFromParam, withLanguage } from './language';

const FOOTER_LINK_STYLE = { color: 'var(--ink-2)', textDecoration: 'none' } as const;

interface CoverageCheckPageProps {
  language?: LanguageCode;
  onLanguageChange?: (language: LanguageCode) => void;
}

/**
 * The check and the part of the footer that is about it, in one language.
 * English with no props: that is what the server writes into the page, and
 * what shows until the address has been read.
 */
export function CoverageCheckPage({ language = 'en', onLanguageChange }: CoverageCheckPageProps) {
  const { copy } = coverageBundle(language);
  return (
    <>
      <CoverageCheck language={language} onLanguageChange={onLanguageChange} />
      <SiteFooter
        note={copy.footerNote}
        currentPath={copy.path}
        thirdColumn={{
          title: copy.footer.title,
          children: (
            <>
              <li>
                <Link href="/" style={FOOTER_LINK_STYLE}>
                  {copy.footer.home}
                </Link>
              </li>
              <li>
                <Link href="/intake" style={FOOTER_LINK_STYLE}>
                  {copy.footer.intake}
                </Link>
              </li>
              <li>
                <Link href="/about" style={FOOTER_LINK_STYLE}>
                  {copy.footer.about}
                </Link>
              </li>
            </>
          ),
        }}
      />
    </>
  );
}

/**
 * The same page, in the language its address names (`?lang=es`).
 *
 * The address is the only place the choice is kept: no storage, no cookie.
 * Picking a language rewrites the address in place, without a request and
 * without a new history entry, so the check above keeps its state: the
 * answers, the question on screen and anything typed for the papers.
 *
 * Reading the address needs the browser, so this must sit inside a
 * `<Suspense>` whose fallback is `<CoverageCheckPage />`.
 */
export function CoverageCheckPageFromAddress() {
  const language = languageFromParam(useSearchParams().get(LANGUAGE_PARAM));
  const changeLanguage = useCallback((next: LanguageCode) => {
    const { pathname, search, hash } = window.location;
    window.history.replaceState(null, '', withLanguage(pathname, search, hash, next));
  }, []);
  return <CoverageCheckPage language={language} onLanguageChange={changeLanguage} />;
}
