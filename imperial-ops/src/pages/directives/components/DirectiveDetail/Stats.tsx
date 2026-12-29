/* The four numbers a decision rests on, in one line: how sure the engine is, how much of what it
 * matches is chatter, how many breaches it matched, and how many of those were real. */

import { pct } from '../../../../lib/format';
import { isLowConfidence } from '../../model/policy';
import type { Directive } from '../../model/types';
import '../../../../components/Stats/Stats.css';

export function Stats({ directive }: { directive: Directive }) {
  const { confidence, purity, breachCount, evidence } = directive;
  return (
    <dl className="mn-stats" data-tour="stats">
      <Stat label="Confidence" value={pct(confidence)} tone={isLowConfidence(directive) ? 'warn' : undefined} />
      <Stat label="Purity" value={pct(purity)} />
      <Stat label="Matched" value={breachCount.toLocaleString('en-GB')} />
      <Stat label="Real breaches" value={String(evidence.referrals)} tone={evidence.referrals ? 'bad' : undefined} />
    </dl>
  );
}

const Stat = ({ label, value, tone }: { label: string; value: string; tone?: 'warn' | 'bad' }) => (
  <div className="mn-stat" data-tone={tone}>
    <dt>{label}</dt>
    <dd className="mn-stat-value">{value}</dd>
  </div>
);
