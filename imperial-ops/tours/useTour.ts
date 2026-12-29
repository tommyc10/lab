/* The guided tour: whether it's showing, and which step it's on. It only ever starts when asked
 * (⌘K › Take the tour): a page never opens with something in front of it. */

import { useState } from 'react';

export function useTour(stepCount: number) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  return {
    open,
    index,
    start() {
      setIndex(0);
      setOpen(true);
    },
    go: (i: number) => setIndex(Math.min(stepCount - 1, Math.max(0, i))),
    finish: () => setOpen(false),
  };
}

export type Tour = ReturnType<typeof useTour>;

/** Which tour to show. By default it picks for itself: the full one, or the lite one if the
 *  machine is struggling. `?tour=lite` or `?tour=full` in the address forces one. */
export function tourMode(): boolean | 'auto' {
  const mode = new URLSearchParams(window.location.search).get('tour');
  return mode === 'lite' ? true : mode === 'full' ? false : 'auto';
}
