/* What the directive hides (or would hide) over its evidence window, shown before you decide. */

import { estimateImpact } from '../../model/policy';
import type { Directive } from '../../model/types';
import './ImpactCard.css';

const HEADING = { active: 'Impact so far', petitioned: 'If sanctioned', inactive: 'If enforced' } as const;

export function ImpactCard({ directive }: { directive: Directive }) {
  const impact = estimateImpact(directive);
  return (
    <section className="mn-sec">
      <h3>
        {HEADING[directive.status]}
        <span className="mn-subtle">{directive.evidence.window.toLowerCase()}</span>
      </h3>
      <div className="mn-backtest mn-impact">
        <div>
          <b>{impact.silenced}</b>
          <span>breaches hidden</span>
        </div>
        <div data-bad={impact.referred > 0 || undefined}>
          <b>{impact.referred}</b>
          <span>referred</span>
        </div>
        <div>
          <b>{impact.hoursSaved}h</b>
          <span>time saved</span>
        </div>
      </div>
    </section>
  );
}
