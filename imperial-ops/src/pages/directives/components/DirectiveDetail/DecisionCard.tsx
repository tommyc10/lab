/* The card at the top of the rail: who petitioned the directive, what it's doing now, and the
 * buttons to change that. When a decision starts, the Composer takes this card's place.
 *
 * A decision just made here (`landed`) heads the card in the petitioner's place: what was done,
 * and the reason given. The wave that carries the form into the card ends on it. */

import { AlertTriangle, Check } from 'lucide-react';
import { NOW } from '../../../../lib/clock';
import { pct } from '../../../../lib/format';
import { crewById } from '../../data/mockData';
import { recordVerb } from '../../model/labels';
import { LOW_CONFIDENCE, isLowConfidence, lastDecision } from '../../model/policy';
import type { Directive, DirectiveAction } from '../../model/types';
import { phaseOf, when } from '../../model/window';
import { ActionButtons } from '../common/ActionButtons';
import { Petitioner } from './Petitioner';
import './DecisionCard.css';

/** One sentence on what the directive is doing right now. */
function currentEffect(directive: Directive) {
  const crew = crewById(directive.crewId).name;
  if (directive.status === 'petitioned') {
    const by = directive.source === 'officer' ? 'Suggested by an officer' : 'Petitioned by the fleet computer';
    return `${by}. Nothing is silenced until a person sanctions it.`;
  }
  const phase = phaseOf(directive);
  if (phase === 'running') return `Silencing matching breaches for ${crew} until ${when(directive.window!.end, NOW)}, then it turns itself off.`;
  if (phase === 'upcoming')
    return `Not silencing yet. From ${when(directive.window!.start, NOW)} to ${when(directive.window!.end, NOW)} it silences matching breaches for ${crew}, then turns itself off.`;
  if (directive.status === 'active') return `Silencing matching breaches for ${crew}.`;
  return `Not silencing. Matching breaches page ${crew}.`;
}

/** A decision this card has just taken. */
export interface Landed {
  action: DirectiveAction;
  reason: string;
}

export function DecisionCard({ directive, landed, onAction }: { directive: Directive; landed?: Landed | null; onAction: (action: DirectiveAction) => void }) {
  return (
    <div className="mn-decide">
      {landed ? (
        <div className="mn-decide-landed" role="status">
          <span className="mn-decide-check" data-on={directive.status === 'active' || undefined}>
            <Check size={13} strokeWidth={2.5} />
          </span>
          <div className="mn-decide-landed-text">
            <div className="mn-decide-landed-title">
              {directive.id} {recordVerb(lastDecision(directive)!)}
            </div>
            <div className="mn-decide-landed-sub">Just now · reason saved to the ship’s log</div>
            <q className="mn-decide-reason">{landed.reason.trim()}</q>
          </div>
        </div>
      ) : (
        <Petitioner directive={directive} />
      )}
      <div className="mn-decide-title">Decision</div>
      <p>{currentEffect(directive)}</p>
      <div className="mn-decide-actions">
        <ActionButtons directive={directive} onAction={onAction} />
      </div>
      {isLowConfidence(directive) && directive.status !== 'active' && (
        <p className="mn-decide-note">
          <AlertTriangle size={13} /> Below {pct(LOW_CONFIDENCE)} confidence. Enforcing needs an override.
        </p>
      )}
      <p className="mn-decide-foot">Every change needs a written reason.</p>
    </div>
  );
}
