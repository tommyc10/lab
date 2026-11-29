/* The confirmation after a plan is started or changed. sonner handles when it appears and
 * disappears; the look is the Directives page's decision toast. */

import { Check } from 'lucide-react';
import type { RefitPlan } from '../../model/types';
import '../../../directives/components/common/DecisionToast.css';

export function PlanToast({ plan, changed }: { plan: RefitPlan; changed: boolean }) {
  return (
    <div className="mn-toast">
      <span className="mn-toast-icon">
        <Check size={13} strokeWidth={2.5} />
      </span>
      <div>
        <div className="mn-toast-title">
          {plan.id} {changed ? 'changed' : 'started'}
        </div>
        <div className="mn-toast-sub">Reason recorded in the ship’s log</div>
      </div>
    </div>
  );
}
