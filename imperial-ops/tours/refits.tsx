/* The refits page's tour: what it says, in order. Each step points at an element
 * marked `data-tour="…"` in src/pages/refits; a step with no target is a centred
 * card over the whole (blurred) page. Same engine as the other tours (Tour.tsx). */

import type { TourStep } from './Tour';

export const REFITS_TOUR: TourStep[] = [
  {
    title: 'These are the refits',
    body: (
      <>
        A refit is a stretch of planned work. While one is in place, signals from the things it covers are held
        back, because the work is expected to set them off.
      </>
    ),
  },
  {
    target: 'cw-list',
    side: 'right',
    title: 'Sorted into crews',
    body: (
      <>
        Each row is a crew, or a family of device where nobody set a crew, with how many refits are in place and how many
        are late. The ones with something late come first.
      </>
    ),
  },
  {
    target: 'cw-timeline',
    side: 'top',
    title: 'One crew on a timeline',
    body: (
      <>
        A bar for each refit, ten to a page, with a line at now. Solid is done, the lighter part is still planned, an
        outline hasn't started, and orange means it has run past its planned end. Move with <kbd>J</kbd> <kbd>K</kbd>.
      </>
    ),
  },
  {
    target: 'cw-tools',
    side: 'bottom',
    title: 'Which refits, and how much time',
    body: (
      <>
        The tabs choose what's in place, late, not started or ended. Fit stretches the timeline to the refits showing;
        24h, 3d and 7d look a fixed distance around now.
      </>
    ),
  },
  {
    target: 'cw-detail',
    side: 'left',
    title: 'One refit, in full',
    body: <>Why it's there, its timeline among its neighbours, exactly what it covers, and how many signals it has held back.</>,
  },
];
