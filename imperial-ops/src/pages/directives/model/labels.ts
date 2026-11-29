/* The words the UI shows for each value. Lookup tables instead of if/else:
 * `Record<DirectiveAction, string>` makes TypeScript insist on an entry for every action. */

import { wasDenied } from './policy';
import type { RecordEntry, Resolution, Directive, DirectiveAction, DirectiveSource, DirectiveStatus } from './types';
import { isUpcoming, lengthOf, startsLater } from './window';

export const ACTION_LABEL: Record<DirectiveAction, string> = {
  sanction: 'Sanction',
  deny: 'Deny',
  enforce: 'Enforce',
  rescind: 'Rescind',
};

/** What the submit button says while the fleet computer applies the decision. */
export const ACTION_DOING: Record<DirectiveAction, string> = {
  sanction: 'Sanctioning',
  deny: 'Denying',
  enforce: 'Enforcing',
  rescind: 'Rescinding',
};

/** The keyboard shortcut for each action. */
export const ACTION_KEY: Record<DirectiveAction, string> = { sanction: 'S', deny: 'X', enforce: 'E', rescind: 'R' };

export const STATUS_LABEL: Record<DirectiveStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  petitioned: 'Petitioned',
};

export const SOURCE_LABEL: Record<DirectiveSource, string> = {
  'probe-droid': 'Probe droid',
  'tactical-droid': 'Tactical droid',
  'echo-scanner': 'Echo scanner',
  officer: 'Officer',
};

export const RESOLUTION_LABEL: Record<Resolution, string> = {
  'auto-cleared': 'Auto-cleared',
  'closed-no-action': 'Closed, no action',
  duplicate: 'Duplicate',
  worked: 'Worked, minor',
  referred: 'Referred',
};

/** "Denied" isn't a status of its own, so it's worked out from the ship’s log. Nor is
 *  "Scheduled": an inactive directive with a window waiting to start. */
export function statusLabel(directive: Directive) {
  if (isUpcoming(directive)) return 'Scheduled';
  return wasDenied(directive) ? 'Denied' : STATUS_LABEL[directive.status];
}

/** The status dot: a scheduled directive's is a hollow green ring, filling in when its window starts. */
export const dotStatus = (directive: Directive) => (isUpcoming(directive) ? 'scheduled' : directive.status);

/** Rescinding a directive whose window hasn't started cancels the window: it says so. */
const cancels = (directive: Directive, action: DirectiveAction) => action === 'rescind' && isUpcoming(directive);

/** A button's words, for this directive. */
export const actionLabel = (directive: Directive, action: DirectiveAction) => (cancels(directive, action) ? 'Cancel window' : ACTION_LABEL[action]);

/** What a record entry says was done: "sanctioned", "enforced for 72h", "scheduled", "window cancelled". */
export function recordVerb(entry: RecordEntry) {
  if (entry.action === 'flagged') return 'marked not chatter';
  if (entry.action === 'unflagged') return 'removed the not-chatter note';
  if (!entry.window) return entry.action;
  if (entry.action === 'rescinded') return 'window cancelled';
  if (entry.action === 'sanctioned' || entry.action === 'enforced')
    return startsLater(entry.window, entry.at) ? 'scheduled' : `${entry.action} for ${lengthOf(entry.window)}`;
  return entry.action;
}

