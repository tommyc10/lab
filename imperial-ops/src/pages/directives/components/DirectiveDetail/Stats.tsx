/* The row of number cards at the top of a directive: confidence, purity, breaches, referred. */

import type { ReactNode } from 'react';
import { pct } from '../../../../lib/format';
import { LOW_CONFIDENCE, isLowConfidence } from '../../model/policy';
import type { Directive } from '../../model/types';
import './Stats.css';

export function Stats({ directive }: { directive: Directive }) {
  const low = isLowConfidence(directive);
  return (
    <div className="mn-stats" data-tour="stats">
      <Stat label="Confidence" value={pct(directive.confidence)} meter={directive.confidence} tone={low ? 'warn' : undefined}>
        {low && <span className="mn-chip-warn">Below {pct(LOW_CONFIDENCE)}</span>}
      </Stat>
      <Stat label="Purity" value={pct(directive.purity)} meter={directive.purity} />
      <Stat label="Breaches" value={String(directive.breachCount)}>
        <span className="mn-subtle">{directive.evidence.window.toLowerCase()}</span>
      </Stat>
      <Stat label="Referred" value={String(directive.evidence.referrals)} tone={directive.evidence.referrals ? 'bad' : undefined}>
        <span className="mn-subtle">real breaches matched</span>
      </Stat>
    </div>
  );
}

/** One card. `meter` (0–1) draws a bar under the number; `tone` colours it. */
function Stat({
  label,
  value,
  meter,
  tone,
  children,
}: {
  label: string;
  value: string;
  meter?: number;
  tone?: 'warn' | 'bad';
  children?: ReactNode;
}) {
  return (
    <div className="mn-stat" data-tone={tone}>
      <div className="mn-stat-label">{label}</div>
      <div className="mn-stat-value">{value}</div>
      {meter !== undefined && (
        <div className="mn-meter" aria-hidden>
          <span style={{ transform: `scaleX(${meter})` }} />
        </div>
      )}
      {children && <div className="mn-stat-foot">{children}</div>}
    </div>
  );
}
