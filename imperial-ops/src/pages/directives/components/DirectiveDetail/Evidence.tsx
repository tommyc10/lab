/* Why the directive was petitioned: the summary, a warning if it matched a real breach,
 * the conditions it matches on (written like code), and a few key facts. */

import { AlertTriangle } from 'lucide-react';
import { shortDate } from '../../../../lib/format';
import { crewById } from '../../data/mockData';
import type { RelatedBreach, Directive } from '../../model/types';
import './Evidence.css';

export function Evidence({ directive, onOpenBreach }: { directive: Directive; onOpenBreach: (breach: RelatedBreach) => void }) {
  const crew = crewById(directive.crewId);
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
            <span className="mn-code-kw">{i === 0 ? 'where' : '  and'}</span> {c.field}{' '}
            <span className="mn-code-op">{c.op}</span> <span className="mn-code-val">{c.value}</span>
          </div>
        ))}
        {/* Every directive is locked to one crew. */}
        <div>
          <span className="mn-code-kw">  and</span> crew <span className="mn-code-op">=</span>{' '}
          <span className="mn-code-val">{crew.name}</span> <span className="mn-code-cm">// scope, locked</span>
        </div>
      </div>
      <dl className="mn-kv">
        <div>
          <dt>Median clear</dt>
          <dd>{directive.evidence.medianClear}</dd>
        </div>
        <div>
          <dt>Recurrence</dt>
          <dd>{directive.evidence.recurrence}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{shortDate(directive.createdAt)}</dd>
        </div>
      </dl>
    </section>
  );
}
