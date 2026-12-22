/* The hour in four numbers, in the order they happened to a signal: it arrived, a directive hid
 * it, or it was folded into a breach, or it reached an officer. The last one is the one
 * that costs someone's attention, so it's the one that's lit. What each number is never changes,
 * so while they're on their way only the numbers and shares are shapes. */

import { Word } from '../../../../components/Skeleton';
import { num, pct } from '../../../../lib/format';
import type { Tally as Counts } from '../../model/types';
import './Tally.css';

/** How wide each number and its share usually are, while they're on their way. */
const WIDTH = { total: [46, 0], hidden: [46, 24], folded: [46, 24], hailed: [31, 17] };

export function Tally({
  counts,
  rewound,
}: {
  /** Null until the stream answers. */
  counts: Counts | null;
  /** The stream is rewound: these are the totals up to then. */
  rewound: boolean;
}) {
  const count = (of: keyof typeof WIDTH) => (counts ? num(counts[of]) : <Word w={WIDTH[of][0]} />);
  const share = (of: keyof typeof WIDTH) => (counts ? pct(counts.total && counts[of] / counts.total) : <Word w={WIDTH[of][1]} />);
  return (
    <dl className="al-tally" data-tour="al-tally">
      <div>
        <dt>Signals</dt>
        <dd>{count('total')}</dd>
        <span className="mn-subtle">{rewound ? 'up to the playhead' : 'in the last hour'}</span>
      </div>
      <div>
        <dt>Hidden by directives</dt>
        <dd>{count('hidden')}</dd>
        <span className="mn-subtle">{share('hidden')} never seen</span>
      </div>
      <div>
        <dt>Folded</dt>
        <dd>{count('folded')}</dd>
        <span className="mn-subtle">{share('folded')} joined a breach</span>
      </div>
      <div data-lit>
        <dt>Reached an officer</dt>
        <dd>{count('hailed')}</dd>
        <span className="mn-subtle">{share('hailed')} opened a breach</span>
      </div>
    </dl>
  );
}
