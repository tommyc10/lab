/* The confirmation shown after a decision. sonner handles when it appears and
 * disappears; this component is only what it looks like. */

import { Check } from 'lucide-react';
import { recordVerb } from '../../model/labels';
import { lastDecision } from '../../model/policy';
import type { Directive } from '../../model/types';
import './DecisionToast.css';

/** `directive` as the decision left it: its last record entry says what was done ("scheduled", "enforced for 72h"). */
export function DecisionToast({ directive }: { directive: Directive }) {
  return (
    <div className="mn-toast">
      <span className="mn-toast-icon">
        <Check size={13} strokeWidth={2.5} />
      </span>
      <div>
        <div className="mn-toast-title">
          {directive.id} {recordVerb(lastDecision(directive)!)}
        </div>
        <div className="mn-toast-sub">Reason recorded in the ship’s log</div>
      </div>
    </div>
  );
}
