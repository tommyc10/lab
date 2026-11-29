/* The signals page's tour: what it says, in order. Each step points at an element marked
 * `data-tour="…"` in src/pages/signals; a step with no target is a centred card over the
 * whole (blurred) page. Same engine as the other tours (Tour.tsx); only the words differ. */

import type { TourStep } from './Tour';

export const SIGNALS_TOUR: TourStep[] = [
  {
    title: 'This is the stream',
    body: (
      <>
        Every signal the sensors send, as it arrives, and what became of it. Most are hidden by a directive or folded into an
        breach that's already open. A few reach an officer.
      </>
    ),
  },
  {
    target: 'al-water',
    side: 'bottom',
    title: 'One dot is one signal',
    body: (
      <>
        Above the line, an officer saw it. Below the line, a directive hid it. Time runs left to right, and new signals arrive at
        the right edge. Drag across the chart, or press <kbd>←</kbd> <kbd>→</kbd>, to rewind the last hour.
      </>
    ),
  },
  {
    target: 'al-preview',
    side: 'bottom',
    title: 'Try the petitioned directives first',
    body: (
      <>
        Press <kbd>P</kbd> and the signals the petitioned directives would hide sink below the line as rings. A red ring opened an
        breach: that's a hail that would stop arriving. See it here before you sanction anything.
      </>
    ),
  },
  {
    target: 'al-feed',
    side: 'right',
    title: 'The same signals, as a list',
    body: (
      <>
        Search it, or keep only what reached an officer. Move with <kbd>J</kbd> <kbd>K</kbd>. Picking a row marks its dot on
        the chart, and picking a dot finds its row.
      </>
    ),
  },
  {
    target: 'al-trace',
    side: 'top',
    title: 'What happened to this one',
    body: <>Where it came from, which directive it fits, and where it ended up. With nothing picked, it follows the latest signal to reach an officer.</>,
  },
  {
    target: 'al-directives',
    side: 'top',
    title: 'The directives doing the work',
    body: <>Point at a directive to light up its signals on the chart. Press it to narrow the list to them, or open it to make a decision.</>,
  },
];
