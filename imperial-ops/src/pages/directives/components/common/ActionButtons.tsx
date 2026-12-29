/* The Sanction / Deny / Enforce / Rescind buttons for a directive. Which ones appear
 * comes from the policy, never hard-coded. Used in the action bar, the decision card
 * and the breaches panel. */

import { ACTION_KEY, actionLabel } from '../../model/labels';
import { actionsFor, turnsOn } from '../../model/policy';
import type { Directive, DirectiveAction } from '../../model/types';

export function ActionButtons({ directive, onAction }: { directive: Directive; onAction: (action: DirectiveAction) => void }) {
  return actionsFor(directive).map((action) => (
    <button
      key={action}
      className="mn-btn"
      data-variant={turnsOn(action) ? 'primary' : 'danger'}
      title={`${ACTION_KEY[action]}`}
      aria-keyshortcuts={ACTION_KEY[action]}
      onClick={() => onAction(action)}
    >
      {actionLabel(directive, action)}
    </button>
  ));
}
