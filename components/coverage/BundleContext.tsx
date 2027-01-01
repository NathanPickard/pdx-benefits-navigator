'use client';

import { createContext, useContext } from 'react';

import { ENGLISH_BUNDLE, type CoverageBundle } from './bundles';

const BundleContext = createContext<CoverageBundle>(ENGLISH_BUNDLE);

/** Sets the wording every screen of the check reads. */
export const CoverageBundleProvider = BundleContext.Provider;

/** The wording of the check in the active language. English outside a provider. */
export function useCoverageBundle(): CoverageBundle {
  return useContext(BundleContext);
}
