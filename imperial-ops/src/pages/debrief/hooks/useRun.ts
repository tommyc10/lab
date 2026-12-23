/* A replay run, as the page sees it: three steps the engine works through (read the dispatches,
 * load the logic, match), then the result. Each step's figure shows the moment that step is
 * done, so the page's opening sentence completes itself as the run goes, and the report lands
 * when matching ends. What's on screen from the run before stays (stale, not gone), so a
 * change of scope never flashes the page empty. It also outlives the page: coming back shows the
 * last run at once, and only runs again if something it depends on has changed.
 *
 * The prototype computes in a few milliseconds; the steps stand in for the real engine's reads,
 * at the pace a real run takes. A warm run (after the first) is quicker. */

import { useEffect, useRef, useState } from 'react';
import { isHere } from '../../../hooks/useFetched';

export type Run<T> = {
  /** Steps finished, 0 to 3. */
  step: number;
  /** The run in progress, known from the start; read each figure only once its step is done. */
  next: T;
  /** What the report shows: the last finished run, or null before the first one finishes. */
  shown: T | null;
  done: boolean;
};

/** The last finished run, kept while the page is away. One for each kind of run. */
export type Kept<T> = { last: { key: string; value: T } | null };

const COLD = [480, 400, 620];
const WARM = [200, 170, 300];

export function useRun<T>(kept: Kept<T>, key: string, compute: () => T): Run<T> {
  const latest = useRef(compute);
  latest.current = compute;
  const [run, setRun] = useState<Run<T>>(() => {
    // The sign-in's loading screen has already fetched the first one.
    if (!kept.last && isHere('debrief')) kept.last = { key, value: compute() };
    const shown = kept.last?.value ?? null;
    return kept.last?.key === key ? { step: 3, next: kept.last.value, shown, done: true } : { step: 0, next: compute(), shown, done: false };
  });
  const computedFor = useRef(key);
  /** The run that was already finished when the page opened, until something else is asked for. */
  const settled = useRef(run.done ? key : null);

  useEffect(() => {
    if (settled.current === key) return;
    settled.current = null;
    // Warm only once a run has finished, so React's development double-start still reads cold.
    const pace = kept.last ? WARM : COLD;
    const next = computedFor.current === key ? run.next : latest.current();
    computedFor.current = key;
    setRun((r) => ({ step: 0, next, shown: r.shown, done: false }));
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    pace.forEach((ms, i) => {
      at += ms;
      const last = i === pace.length - 1;
      timers.push(
        setTimeout(() => {
          if (last) kept.last = { key, value: next };
          setRun((r) => ({ ...r, step: i + 1, shown: last ? next : r.shown, done: last }));
        }, at),
      );
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return run;
}
