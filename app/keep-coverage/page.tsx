import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AppBar } from '@/components/brand/AppBar';
import { CoverageCheckPage, CoverageCheckPageFromAddress } from '@/components/coverage/CoverageCheckPage';
import { COVERAGE_COPY } from '@/components/coverage/copy';
import { SITE_NAME } from '@/lib/site';

// The page is built once, in English. The title and description stay English
// in every language: they are written at build time, before any address is known.
export const metadata: Metadata = {
  title: `${COVERAGE_COPY.meta.title} — ${SITE_NAME}`,
  description: COVERAGE_COPY.meta.description,
  alternates: { canonical: COVERAGE_COPY.path },
};

export default function KeepCoveragePage() {
  return (
    <>
      <AppBar />
      {/* The language comes from `?lang=`, which only the browser knows. Until it has read it, the English page shows. */}
      <Suspense fallback={<CoverageCheckPage />}>
        <CoverageCheckPageFromAddress />
      </Suspense>
    </>
  );
}
