/* The card at the top of the rail, and the only box on the page: what the directive does, and the
 * buttons to change that. When a decision starts, the Composer takes this card's place.
 *
 * A decision just made here (`landed`) heads the card: what was done, and the reason given. The
 * wave that carries the form into the card ends on it. */

import { Check } from 'lucide-react';
import { NOW } from '../../../../lib/clock';
import { crewById } from '../../data/mockData';
import { recordVerb } from '../../model/labels';
import { lastDecision } from '../../model/policy';
import type { Directive, DirectiveAction } from '../../model/types';
import { phaseOf, when } from '../../model/window';
import { ActionButtons } from '../common/ActionButtons';
import { Impact } from './Impact';
import './DecisionCard.css';

/** One sentence on what the directive is doing right now. A petition isn't doing anything yet. */
function currentEffect(directive: Directive) {
  const crew = crewById(directive.crewId).name;
  if (directive.status === 'petitioned') return null;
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
  const effect = currentEffect(directive);
  return (
    <div className="mn-decide">
      {landed && (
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
      )}
      {effect && <p>{effect}</p>}
      <Impact directive={directive} />
      <div className="mn-decide-actions">
        <ActionButtons directive={directive} onAction={onAction} />
      </div>
    </div>
  );
}
