/* Turning the page of a list that's fetched a page at a time.
 *
 *   page     the page asked for. The pager says it at once, so a click is answered at once.
 *   shown    the page whose rows are on screen. Behind `page` until that one arrives.
 *   phase    'here'     the page asked for is the page shown
 *            'asked'    just asked for: the old rows sit back, in case the answer is quick
 *            'shapes'   it's taking a moment: shapes stand where the rows will land
 *            'landing'  the rows have arrived, and are fading in over the shapes
 *            'failed'   it didn't arrive. Turning to the same page tries again.
 *
 * Next can be pressed again before a page arrives: only the answer for the page you stop on counts.
 * The first page comes with the list, so it's never waited for. */

import { useEffect, useRef, useState } from 'react';

/** How long the old rows only sit back, in ms: shapes that come and go faster than this read as a flicker. */
const GRACE = 120;
/** How long the rows take to land, last one included. The same as mn-row-land and its delays in BreachPage.css. */
const LANDING = 320;

type Phase = 'here' | 'asked' | 'shapes' | 'landing' | 'failed';

export function usePageTurn(fetchPage: (page: number) => Promise<void>) {
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<Phase>('here');
  // Each turn takes a number. An answer, or a timer, from an earlier one is ignored.
  const latest = useRef(0);
  useEffect(() => () => void latest.current++, []);

  /** `eased`: turned with the pointer, so the rows fade in. From the keyboard they're just there. */
  const turn = async (to: number, eased: boolean) => {
    const mine = ++latest.current;
    const current = () => mine === latest.current;
    let waited = false;
    const wait = () => {
      waited = true;
      setPhase('shapes');
    };

    setPage(to);
    // With shapes or a failure on screen there are no rows to sit back, so it's shapes from the start.
    if (phase === 'shapes' || phase === 'failed') wait();
    else {
      setPhase('asked');
      setTimeout(() => current() && wait(), GRACE);
    }

    try {
      await fetchPage(to);
    } catch {
      if (current()) setPhase('failed');
      return;
    }
    if (!current()) return;
    setShown(to);
    if (!waited || !eased) return setPhase('here');
    setPhase('landing');
    setTimeout(() => current() && setPhase('here'), LANDING);
  };

  /** A different list (a search, a filter): back to its first page. */
  const restart = () => {
    latest.current++;
    setPage(0);
    setShown(0);
    setPhase('here');
  };

  return { page, shown, phase, turn, restart };
}

export type PageTurn = ReturnType<typeof usePageTurn>;
