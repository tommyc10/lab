/* The directives page's tour: what it says, in order. Each step points at an element
 * marked `data-tour="…"` in src/; a step with no target is a centred card over the whole
 * (blurred) page. `side` is where the card would like to sit; it moves if there isn't room.
 *
 * To tour another page, write a file like this one and mark that page's elements. */

import type { TourStep } from './Tour';

export interface DirectiveTourStep extends TourStep {
  /** Open a decision on the selected directive for this step, so the form can be shown. */
  showsDecision?: boolean;
}

export const TOUR_STEPS: DirectiveTourStep[] = [
  {
    title: 'Welcome to Directives',
    body: (
      <>
        The fleet computer watches the breach stream and petitions directives that quietly silence the chatter. Nothing is
        silenced until an officer sanctions it. That officer is you. This takes about a minute.
      </>
    ),
  },
  {
    target: 'crews',
    side: 'bottom',
    title: 'Start with your crews',
    body: (
      <>
        Every directive is locked to one crew. Open this to find a crew or system by name; the ones with
        directives waiting on a decision come first. Pin the few you use to keep them in the sidebar.
      </>
    ),
  },
  {
    target: 'list-tools',
    side: 'right',
    title: 'Find the directives that need you',
    body: (
      <>
        Search directives, devices and sources with <kbd>/</kbd>. The tabs split petitioned directives from active and inactive ones,
        Unseen holds overnight suggestions nobody decided on in time, and you can sort by confidence or volume.
      </>
    ),
  },
  {
    target: 'rows',
    side: 'right',
    title: 'The queue',
    body: (
      <>
        Move with <kbd>J</kbd> <kbd>K</kbd>. Confidence under 60% turns orange: those directives might hide something real.
        The selected directive opens on the right.
      </>
    ),
  },
  {
    target: 'stats',
    side: 'bottom',
    title: 'Read the numbers first',
    body: (
      <>
        Confidence is how sure the engine is. Purity is how many matches were truly chatter. Referred counts real
        breaches the directive would have hidden, and you want that at zero.
      </>
    ),
  },
  {
    target: 'evidence',
    side: 'left',
    title: 'Why it was petitioned',
    body: (
      <>
        The conditions read like code, so you can see exactly what gets matched. The last line is the scope: a directive can
        never reach outside its crew.
      </>
    ),
  },
  {
    target: 'decision',
    side: 'left',
    title: 'Make the call',
    body: (
      <>
        Sanction, deny, enforce or rescind. Each has one key: <kbd>S</kbd> <kbd>X</kbd> <kbd>E</kbd> <kbd>R</kbd>.
      </>
    ),
  },
  {
    target: 'composer',
    side: 'left',
    showsDecision: true,
    title: 'Every change needs a reason',
    body: (
      <>
        Write what you checked. It goes to the ship’s log with your name. Sanctioning backtests the last 90 days first, and
        anything under 60% confidence also needs a hold-to-override.
      </>
    ),
  },
  {
    target: 'jump',
    side: 'right',
    title: 'Everything is a keystroke away',
    body: (
      <>
        <kbd>⌘K</kbd> jumps to any directive, filter, crew or action. <kbd>[</kbd> and <kbd>]</kbd> tuck the sidebar and
        list away when you need room.
      </>
    ),
  },
  {
    title: "You're cleared for duty, Admiral",
    body: (
      <>
        Replay this tour any time with <kbd>?</kbd>, or from the help button next to your name.
      </>
    ),
  },
];
