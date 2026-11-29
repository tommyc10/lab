/* The record trail, newest first. Entries are only ever added, never edited. */

import { NOW } from '../../../../lib/clock';
import { ago } from '../../../../lib/format';
import { recordVerb } from '../../model/labels';
import type { Directive } from '../../model/types';
import { rangeOf } from '../../model/window';
import './History.css';

export function History({ directive }: { directive: Directive }) {
  return (
    <section className="mn-sec">
      <h3>History</h3>
      <ol className="mn-timeline">
        {[...directive.record].reverse().map((entry, i) => {
          const verb = recordVerb(entry);
          // A window that starts later turned nothing on yet: grey, not green.
          const tone = verb === 'scheduled' ? 'scheduled' : entry.action;
          return (
          <li key={i} data-action={tone}>
            <div className="mn-tl-head">
              <strong>{entry.actor}</strong>
              <span className="mn-tl-action" data-action={tone}>
                {verb}
              </span>
              {entry.override && <span className="mn-chip-warn">Override</span>}
              <span className="mn-subtle mn-tl-time">{ago(entry.at)}</span>
            </div>
            <p>{entry.reason}</p>
            {entry.window && (
              <p className="mn-tl-window">{rangeOf(entry.window, NOW)}</p>
            )}
          </li>
          );
        })}
      </ol>
    </section>
  );
}
