/* The governance directives: who can do what to a directive, and when.
 * Plain functions with no React in them, so they're easy to read and test.
 * The real backend must enforce the same directives; the browser can always be bypassed. */

import { pct } from '../../../lib/format';
import type { RecordAction, RecordEntry, Impact, Directive, DirectiveAction, DirectiveStatus, DirectiveWindow } from './types';
import { isUpcoming, windowError } from './window';

/** Directives below this confidence need an explicit override before they can be turned on. */
export const LOW_CONFIDENCE = 0.6;

/** The shortest reason we accept for a decision, in characters. */
export const MIN_REASON = 12;

/** Which buttons a directive gets depends on its status, and on a window waiting to start: that one
 *  can be enforced differently (now, or another time) or cancelled ("rescind", before it began). */
export function actionsFor(directive: Directive): DirectiveAction[] {
  if (directive.status === 'petitioned') return ['sanction', 'deny'];
  if (directive.status === 'active') return ['rescind'];
  return isUpcoming(directive) ? ['enforce', 'rescind'] : ['enforce'];
}

/** The status a directive moves to after each action. */
export const NEXT_STATUS: Record<DirectiveAction, DirectiveStatus> = {
  sanction: 'active',
  deny: 'inactive',
  enforce: 'active',
  rescind: 'inactive',
};

/** How each action is written in the ship’s log. */
export const ACTION_PAST: Record<DirectiveAction, RecordAction> = {
  sanction: 'sanctioned',
  deny: 'denied',
  enforce: 'enforced',
  rescind: 'rescinded',
};

export const isLowConfidence = (directive: Directive) => directive.confidence < LOW_CONFIDENCE;

/** Sanction and enforce start silencing breaches; deny and rescind stop it. */
export const turnsOn = (action: DirectiveAction) => action === 'sanction' || action === 'enforce';

export const needsOverride = (directive: Directive, action: DirectiveAction) => turnsOn(action) && isLowConfidence(directive);

/** Checks a decision before it's saved. `ok` is false until every requirement is met.
 *  `window` is the one chosen for a directive turned on for a while, or null for no end. */
export function validate(directive: Directive, action: DirectiveAction, reason: string, override: boolean, window: DirectiveWindow | null, now: Date) {
  const errors: { reason?: string; override?: string; window?: string } = {};
  const len = reason.trim().length;
  if (len === 0) errors.reason = 'A written reason is required for every directive change.';
  else if (len < MIN_REASON) errors.reason = `Add a little more detail (${MIN_REASON - len} more characters).`;
  if (needsOverride(directive, action) && !override)
    errors.override = `Confidence is ${pct(directive.confidence)}, below the ${pct(LOW_CONFIDENCE)} floor. Confirm the override to continue.`;
  if (turnsOn(action) && window) errors.window = windowError(window, now);
  return { ok: !errors.reason && !errors.override && !errors.window, errors };
}

/** Flagging a directive as not chatter leaves its status alone, so it's in the ship’s log but isn't a decision. */
export const isDecision = (entry: RecordEntry) => entry.action !== 'flagged' && entry.action !== 'unflagged';

/** The latest thing done to the directive's status. */
export const lastDecision = (directive: Directive) => directive.record.filter(isDecision).at(-1);

/** A denied directive is stored as "inactive"; its last decision tells the two apart. */
export const wasDenied = (directive: Directive) => directive.status === 'inactive' && lastDecision(directive)?.action === 'denied';

/** What the directive hides (or would hide) over its evidence window. The real app gets this from the backtest API. */
export function estimateImpact(directive: Directive): Impact {
  const silenced = Math.round(directive.breachCount * directive.purity);
  return { silenced, referred: directive.evidence.referrals, hoursSaved: Math.round((silenced * 9) / 60) };
}
