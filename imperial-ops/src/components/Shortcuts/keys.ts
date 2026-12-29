/* Every page's keys, as the shortcuts sheet lists them. What a key does lives with its page
 * (useKeyboardShortcuts); a key added there gets its line here. */

import type { PageId } from '../../lib/route';

/** The caps to press, and what they do. */
export type Shortcut = [caps: string[], does: string];

const LIST: Shortcut[] = [
  [['J', 'K'], 'Next, previous'],
  [['/'], 'Search'],
];

export const PAGE_KEYS: Record<PageId, Shortcut[]> = {
  bridge: [],
  login: [],
  breaches: LIST,
  signals: [...LIST, [['←', '→'], 'Rewind'], [['Space'], 'Pause or go live'], [['P'], 'Preview petitioned directives']],
  refits: [...LIST, [['M'], 'Plan a refit']],
  directives: [
    ...LIST,
    [['S', 'X'], 'Sanction, deny'],
    [['E', 'R'], 'Enforce, rescind'],
    [['F'], 'Mark not chatter'],
    [['O'], 'Found overnight'],
    [['P', 'X', 'T'], 'Petition, dismiss, tighten a suggestion'],
    [['⌘', '↵'], 'Submit a decision'],
  ],
  debrief: [
    [['1', '5'], 'Chapters, first to last'],
    [['R', 'E'], 'Current replay, historical extract'],
    [['A', 'D'], 'An extract’s figures, or its diagnostics'],
    ...LIST,
    [['↵'], 'Open a dispatch’s replay'],
    [['B'], 'Group dispatches by the next field'],
    [['T'], 'Widen dispatches'],
  ],
  projection: [[['J', 'K'], 'Next, previous prediction']],
  clearance: [...LIST, [['N'], 'Summon officers'], [['⌘', '↵'], 'Save changes']],
};

export const EVERYWHERE: Shortcut[] = [
  [['⌘', 'K'], 'Search or jump to anything'],
  [['[', ']'], 'Hide the sidebar, the list'],
  [['Esc'], 'Step back'],
  [['?'], 'This list'],
];
