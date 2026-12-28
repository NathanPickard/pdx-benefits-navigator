'use client';
import { useCallback, useEffect, useState } from 'react';

export type AppStatus = 'not_started' | 'in_progress' | 'applied';
const KEY = 'pdx_app_status';
export type StatusMap = Record<string, AppStatus>;

function read(): StatusMap {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as StatusMap; } catch { return {}; }
}

export function useApplicationStatus() {
  const [map, setMap] = useState<StatusMap>({});
  // Reading localStorage in a useEffect is the standard SSR-safe hydration pattern.
  // The single synchronous setState here is an intentional one-time mount hydration,
  // not the cascading-render anti-pattern the rule targets.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { setMap(read()); }, []); // hydrate after mount (avoids SSR mismatch)
  /* eslint-enable react-hooks/set-state-in-effect */

  const write = useCallback((next: StatusMap) => {
    setMap(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* non-fatal */ }
  }, []);

  const setStatus = useCallback((id: string, s: AppStatus) => {
    write({ ...read(), [id]: s });
  }, [write]);

  /** Clears every saved status and returns what was cleared, so it can be undone. */
  const clearAll = useCallback((): StatusMap => {
    const cleared = read();
    try { localStorage.removeItem(KEY); } catch { /* non-fatal */ }
    setMap({});
    return cleared;
  }, []);

  /** Puts back what `clearAll` returned. A status set since the clear is kept. */
  const restore = useCallback((cleared: StatusMap) => {
    write({ ...cleared, ...read() });
  }, [write]);

  const statusFor = (id: string): AppStatus => map[id] ?? 'not_started';
  const hasAny = Object.keys(map).length > 0;
  return { statusFor, setStatus, clearAll, restore, hasAny };
}
