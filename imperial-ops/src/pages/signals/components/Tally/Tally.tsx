/* The hour in four numbers, in the order they happened to a signal: it arrived, a directive hid
 * it, or it was folded into a breach, or it reached an officer. The last one is the one
 * that costs someone's attention, so it's the one that's lit. */

import { num, pct } from '../../../../lib/format';
import type { Tally as Counts } from '../../model/types';
import './Tally.css';

export function Tally({ counts, rewound }: { counts: Counts; /** The stream is rewound: these are the totals up to then. */ rewound: boolean }) {
  const share = (n: number) => (counts.total ? pct(n / counts.total) : '0%');
  return (
    <dl className="al-tally" data-tour="al-tally">
      <div>
        <dt>Signals</dt>
        <dd>{num(counts.total)}</dd>
        <span className="mn-subtle">{rewound ? 'up to the playhead' : 'in the last hour'}</span>
      </div>
      <div>
        <dt>Hidden by directives</dt>
        <dd>{num(counts.hidden)}</dd>
        <span className="mn-subtle">{share(counts.hidden)} never seen</span>
      </div>
      <div>
        <dt>Folded</dt>
        <dd>{num(counts.folded)}</dd>
        <span className="mn-subtle">{share(counts.folded)} joined a breach</span>
      </div>
      <div data-lit>
        <dt>Reached an officer</dt>
        <dd>{num(counts.hailed)}</dd>
        <span className="mn-subtle">{share(counts.hailed)} opened a breach</span>
      </div>
    </dl>
  );
}
