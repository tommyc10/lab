/* The other directives in the same crew, so you can spot overlaps.
 * Clicking one opens it. */

import { pct } from '../../../../lib/format';
import { crewById } from '../../data/mockData';
import { statusLabel } from '../../model/labels';
import { isLowConfidence } from '../../model/policy';
import type { Directive } from '../../model/types';
import './AlsoInCrew.css';

export function AlsoInCrew({ directive, directives, onSelect }: { directive: Directive; directives: Directive[]; onSelect: (id: string) => void }) {
  const siblings = directives.filter((r) => r.crewId === directive.crewId && r.id !== directive.id);
  return (
    <section className="mn-sec">
      <h3>
        Also in {crewById(directive.crewId).name} <span className="mn-subtle">{siblings.length}</span>
      </h3>
      {siblings.length ? (
        <div className="mn-siblings">
          {siblings.map((r) => (
            <button key={r.id} className="mn-sibling" onClick={() => onSelect(r.id)}>
              <span className="mn-dot" data-status={r.status} aria-label={statusLabel(r)} />
              <span className="mn-truncate">{r.name}</span>
              <span className="mn-row-conf" data-low={isLowConfidence(r) || undefined}>
                {pct(r.confidence)}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mn-p mn-subtle">No other directives silence breaches for this crew.</p>
      )}
    </section>
  );
}
