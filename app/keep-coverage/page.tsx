import type { Metadata } from 'next';
import Link from 'next/link';

import { AppBar } from '@/components/brand/AppBar';
import { SiteFooter } from '@/components/brand/SiteFooter';
import { CoverageCheck } from '@/components/coverage/CoverageCheck';
import { COVERAGE_COPY } from '@/components/coverage/copy';
import { SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: `${COVERAGE_COPY.meta.title} — ${SITE_NAME}`,
  description: COVERAGE_COPY.meta.description,
  alternates: { canonical: COVERAGE_COPY.path },
};

const FOOTER_LINK_STYLE = { color: 'var(--ink-2)', textDecoration: 'none' } as const;

export default function KeepCoveragePage() {
  const { footer } = COVERAGE_COPY;
  return (
    <>
      <AppBar />
      <CoverageCheck />
      <SiteFooter
        note={COVERAGE_COPY.footerNote}
        currentPath={COVERAGE_COPY.path}
        thirdColumn={{
          title: footer.title,
          children: (
            <>
              <li>
                <Link href="/" style={FOOTER_LINK_STYLE}>
                  {footer.home}
                </Link>
              </li>
              <li>
                <Link href="/intake" style={FOOTER_LINK_STYLE}>
                  {footer.intake}
                </Link>
              </li>
              <li>
                <Link href="/about" style={FOOTER_LINK_STYLE}>
                  {footer.about}
                </Link>
              </li>
            </>
          ),
        }}
      />
    </>
  );
}
