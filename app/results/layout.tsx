import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { SITE_NAME } from '@/lib/site';

// The results page is a client component, so its title has to be set here.
export const metadata: Metadata = {
  title: `Your results — ${SITE_NAME}`,
};

export default function ResultsLayout({ children }: { children: ReactNode }) {
  return children;
}
