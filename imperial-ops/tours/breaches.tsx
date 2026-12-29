/* The breaches page's tour: what it says, in order. Each step points at an element marked
 * `data-tour="…"` in src/pages/breaches; a step with no target is a centred card over the
 * whole (blurred) page. Same engine as the other tours (Tour.tsx); only the words differ. */

import type { TourStep } from './Tour';

export const BREACHES_TOUR: TourStep[] = [
  {
    title: 'Every breach has a journey',
    body: (
      <>
        Each one meets the same checkpoints in the same order. Most are stopped at one of them, because they're chatter. The
        ones that aren't go to the Imperial Ops crew, who enrich the dispatch before its owner sees it.
      </>
    ),
  },
  {
    target: 'ic-search',
    side: 'right',
    title: 'Find one',
    body: (
      <>
        The list starts with the latest few. Search by number, title, device, directive or crew to find any other, and move with{' '}
        <kbd>J</kbd> <kbd>K</kbd>.
      </>
    ),
  },
  {
    target: 'ic-head',
    side: 'bottom',
    title: 'The verdict first',
    body: <>What became of it, in one sentence. Red means a real breach was silenced, which is the thing a directive must never do.</>,
  },
  {
    target: 'ic-journey',
    side: 'bottom',
    title: 'How far it got',
    body: (
      <>
        The line is lit as far as the breach travelled, and the checkpoint where it ended is drawn large. The small
        figures on the line are how long each step took. Press a checkpoint to see why it let the breach through, or stopped it.
      </>
    ),
  },
  {
    target: 'ic-stages',
    side: 'top',
    title: 'Why, at each checkpoint',
    body: <>The evidence for each decision: the directive's conditions beside this breach's values, and the dispatch before and after the crew enriched it.</>,
  },
];
