/* The breach table. `wide` adds the device and time-open columns when there's room.
 * Referred breaches are tinted red: those are the real ones a directive must not hide.
 * Every row is a button: clicking it opens that breach (see BreachView). */

import type { CSSProperties } from 'react';
import { Word, spread } from '../../../../components/Skeleton';
import { duration, shortDate } from '../../../../lib/format';
import { RESOLUTION_LABEL } from '../../model/labels';
import type { RelatedBreach } from '../../model/types';
import './BreachList.css';

/** The wide table's column heads. */
const Head = () => (
  <li className="mn-inc-row mn-breaches-head" aria-hidden>
    <span>ID</span>
    <span>Title</span>
    <span>Device</span>
    <span>Resolution</span>
    <span>Open for</span>
    <span>Opened</span>
  </li>
);

/** The table while its breaches are on their way: `rows` of them, in the same columns. */
export function BreachListSkeleton({ rows, wide }: { rows: number; wide: boolean }) {
  return (
    <ul className="mn-breaches" data-wide={wide || undefined} aria-hidden>
      {wide && <Head />}
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} style={{ '--i': i } as CSSProperties}>
          <div className="mn-inc-row">
            <span className="mn-mono mn-subtle">
              <Word w={65} />
            </span>
            <span className="mn-truncate">
              <Word w={spread(i, 190, 250)} />
            </span>
            {wide && (
              <span className="mn-mono mn-subtle mn-truncate">
                <Word w={spread(i + 3, 90, 130)} />
              </span>
            )}
            <span className="mn-res">
              <Word w={spread(i + 5, 52, 79)} />
            </span>
            {wide && (
              <span className="mn-subtle mn-inc-date">
                <Word w={spread(i + 7, 25, 42)} />
              </span>
            )}
            <span className="mn-subtle mn-inc-date">
              <Word w={38} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function BreachList({
  breaches,
  wide,
  onOpen,
}: {
  breaches: RelatedBreach[];
  wide: boolean;
  onOpen: (breach: RelatedBreach) => void;
}) {
  return (
    <ul className="mn-breaches" data-wide={wide || undefined}>
      {wide && <Head />}
      {breaches.map((breach, i) => (
        <li key={breach.id} style={{ '--i': i } as CSSProperties}>
          <button
            className="mn-inc-row"
            data-referred={breach.resolution === 'referred' || undefined}
            onClick={() => onOpen(breach)}
          >
            <span className="mn-mono mn-subtle">{breach.id}</span>
            <span className="mn-truncate">{breach.title}</span>
            {wide && <span className="mn-mono mn-subtle mn-truncate">{breach.device}</span>}
            <span className="mn-res" data-res={breach.resolution}>
              {RESOLUTION_LABEL[breach.resolution]}
            </span>
            {wide && <span className="mn-subtle mn-inc-date">{duration(breach.minutesOpen)}</span>}
            <span className="mn-subtle mn-inc-date">{shortDate(breach.openedAt)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
