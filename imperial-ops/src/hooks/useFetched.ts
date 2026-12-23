/* Whether what a page asks for has arrived. The data is a mock, so it's always there; this
 * stands in for the request, so each page shows what it would show while waiting on a real one
 * (its skeleton: see components/Skeleton.tsx).
 *
 * One thing to ask for per page, so its columns land together, and one per breach, whose journey is
 * fetched when it's picked. The sidebar's counts are their own, shared with Home. The debrief is
 * asked for by its runs, which take their own time (pages/debrief/hooks/useRun). What has arrived is kept for the life of the app, as a query cache
 * would keep it: going back to a page never shows its skeleton again, a reload does.
 *
 * In the real app this is the data layer's own "has it loaded", and this file goes. */

import { useEffect } from 'react';
import { create } from 'zustand';

export type Fetch = 'counts' | 'signals' | 'refits' | 'directives' | 'clearance' | 'projection' | 'debrief' | 'breaches' | `breach/${string}`;

/** How long a request takes, in ms. As made up as the data. */
export const FETCH_WAIT = 700;

const useHere = create<{ here: ReadonlySet<Fetch> }>(() => ({ here: new Set() }));

/** What has been asked for, so two components (or StrictMode's second effect) ask once. */
const asked = new Set<Fetch>();

/** Say something is already here: the sign-in's loading screen fetches the page it opens. */
export function land(...what: Fetch[]) {
  what.forEach((one) => asked.add(one));
  useHere.setState(({ here }) => ({ here: new Set([...here, ...what]) }));
}

/** Whether it's here now, without asking for it. */
export const isHere = (what: Fetch) => useHere.getState().here.has(what);

/** Asks for it the first time anything needs it. True from the moment it lands. Null asks for nothing. */
export function useFetched(what: Fetch | null): boolean {
  useEffect(() => {
    if (!what || asked.has(what)) return;
    asked.add(what);
    // Not cleared when the page goes: a request carries on, and its answer is kept.
    setTimeout(() => land(what), FETCH_WAIT);
  }, [what]);
  return useHere((s) => what !== null && s.here.has(what));
}
