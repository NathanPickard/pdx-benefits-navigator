'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { cacheAnalysis, readCachedAnalysis } from '@/lib/resultsCache';
import { SESSION_KEYS, readPrebaked, readStoredIntake } from '@/lib/sessionState';
import { PROGRAMS } from '@/lib/programs';
import type { AnalysisErrorRecovery } from '@/lib/claudeBrowser';
import type { AnalysisOutput, IntakeData } from '@/types/program';

export type LoadingProgress = { evaluated: string[] };

/**
 * What the error screen offers: a live analysis's recovery, or a way back to
 * the demos when pre-baked demo data could not be read.
 */
export type ErrorRecovery = AnalysisErrorRecovery | 'back-to-demos';

export type State =
  | { kind: 'loading'; progress: LoadingProgress }
  | { kind: 'ok'; data: AnalysisOutput }
  | { kind: 'error'; message: string; recovery: ErrorRecovery }
  | { kind: 'needs-key' };

// Demo replay pacing: one program ticks off every DEMO_TICK_MS, then the
// results appear DEMO_FINISH_DELAY_MS after the last one.
const DEMO_TICK_MS = 438;
const DEMO_FINISH_DELAY_MS = 250;

/** Loading with no programs checked yet. Shared, so setting it again is a no-op. */
const FRESH_LOADING: State = { kind: 'loading', progress: { evaluated: [] } };

// State updater that records one more evaluated program while loading.
function appendEvaluated(id: string): (s: State) => State {
  return (s) =>
    s.kind === 'loading'
      ? { ...s, progress: { evaluated: [...s.progress.evaluated, id] } }
      : s;
}

/**
 * Loads the analysis on mount: a pre-baked demo (optionally replayed), a
 * cached live result, or a fresh streamed analysis using the user's key.
 * `retry` runs the load again after an error. So does saving a key from the
 * error screen, which is why `keySaveCount` is here: saving the same key again
 * leaves `apiKey` as it was.
 */
export function useAnalysisLoader(
  apiKey: string | null,
  hydrated: boolean,
  keySaveCount: number
): { state: State; intake: IntakeData | null; retry: () => void } {
  const router = useRouter();
  const [state, setState] = useState<State>(FRESH_LOADING);
  const [intake, setIntake] = useState<IntakeData | null>(null);
  const [attempt, setAttempt] = useState(0);

  // The effect shows the loading view when it starts the new analysis.
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Saving a key from the error screen is a retry, even when the key is the
  // same one (its permissions or credits may have been fixed at Anthropic).
  // In any other state, saving the same key again does nothing: restarting a
  // running analysis would bill the user twice. Saving a different key does
  // restart it, because the effect below depends on `apiKey`. Adjusting state
  // during render keeps this in the same pass as a changed `apiKey`, so a new
  // key starts one analysis, not two.
  const [seenKeySaveCount, setSeenKeySaveCount] = useState(keySaveCount);
  if (seenKeySaveCount !== keySaveCount) {
    setSeenKeySaveCount(keySaveCount);
    if (state.kind === 'error') setAttempt((n) => n + 1);
  }

  // This effect reads browser-only sessionStorage and orchestrates the on-mount
  // data load (demo replay or live streaming analysis), so the synchronous
  // setState calls are intentional load-once-on-mount transitions, not the
  // cascading-render anti-pattern the rule targets.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!hydrated) return; // wait for key hydration before deciding what to do

    // Demo routes stash a pre-baked AnalysisOutput here so the dashboard can
    // skip the API call entirely.
    if (sessionStorage.getItem(SESSION_KEYS.prebaked)) {
      const output = readPrebaked();
      if (!output) {
        setState({ kind: 'error', message: 'Could not load demo data.', recovery: 'back-to-demos' });
        return;
      }
      setIntake(readStoredIntake());

      const simulate = sessionStorage.getItem(SESSION_KEYS.demoSimulate) === '1';
      if (!simulate) {
        setState({ kind: 'ok', data: output });
        return;
      }

      // Defer removing the flag until the simulation finishes — otherwise
      // StrictMode's double-effect-invocation eats it on the first cleanup
      // and the second run shows results instantly.
      // A replay that restarts (a key saved partway through) counts from zero.
      setState(FRESH_LOADING);
      const programIds = PROGRAMS.map((p) => p.id);
      let i = 0;
      let finishTimeout: ReturnType<typeof setTimeout> | null = null;
      const interval = setInterval(() => {
        if (i >= programIds.length) {
          clearInterval(interval);
          finishTimeout = setTimeout(() => {
            sessionStorage.removeItem(SESSION_KEYS.demoSimulate);
            setState({ kind: 'ok', data: output });
          }, DEMO_FINISH_DELAY_MS);
          return;
        }
        setState(appendEvaluated(programIds[i++]));
      }, DEMO_TICK_MS);

      return () => {
        clearInterval(interval);
        if (finishTimeout) clearTimeout(finishTimeout);
      };
    }

    // A missing, partial or corrupt intake sends the user back to the form.
    const parsed = readStoredIntake();
    if (!parsed) {
      router.replace('/intake');
      return;
    }
    setIntake(parsed);

    if (!apiKey) {
      setState({ kind: 'needs-key' });
      return;
    }

    const cached = readCachedAnalysis(parsed);
    if (cached) {
      setState({ kind: 'ok', data: cached });
      return;
    }

    // Every new analysis starts from the loading view, whatever was on screen:
    // an error after Try again, or the key prompt or an error after a new key.
    setState(FRESH_LOADING);

    let cancelled = false;
    (async () => {
      const { analyzeEligibilityStream } = await import('@/lib/claudeBrowser');
      for await (const event of analyzeEligibilityStream(apiKey, parsed)) {
        if (cancelled) return;
        if (event.type === 'progress') {
          setState(appendEvaluated(event.programId));
        } else if (event.type === 'complete') {
          cacheAnalysis(parsed, event.output);
          setState({ kind: 'ok', data: event.output });
        } else {
          setState({ kind: 'error', message: event.message, recovery: event.recovery });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router, apiKey, hydrated, attempt]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return { state, intake, retry };
}
