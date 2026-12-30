/* Why the directive was petitioned: the summary, a warning if it matched a real breach,
 * and the conditions a breach has to meet, all of them. Its crew is one too, and is under the title. */

import { AlertTriangle } from 'lucide-react';
import type { RelatedBreach, Directive } from '../../model/types';
import './Evidence.css';

export function Evidence({ directive, onOpenBreach }: { directive: Directive; onOpenBreach: (breach: RelatedBreach) => void }) {
  const referred = directive.related.filter((i) => i.resolution === 'referred');

  return (
    <section className="mn-sec" data-tour="evidence">
      <h3>Evidence</h3>
      <p className="mn-p">{directive.evidence.summary}</p>
      {referred.length > 0 && (
        <div className="mn-callout">
          <AlertTriangle size={14} />
          <span>
            Matched a real breach: <strong>{referred[0].title}</strong> <span className="mn-mono">{referred[0].id}</span>
          </span>
          <button className="mn-link" onClick={() => onOpenBreach(referred[0])}>
            Open
          </button>
        </div>
      )}
      <div className="mn-code">
        {directive.evidence.conditions.map((c, i) => (
          <div key={i}>
            {c.field} <span className="mn-code-op">{c.op}</span> <span className="mn-code-val">{c.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
