/* The breach table. `wide` adds the device and time-open columns when there's room.
 * Referred breaches are tinted red: those are the real ones a directive must not hide.
 * Every row is a button: clicking it opens that breach (see BreachView). */

import { duration, shortDate } from '../../../../lib/format';
import { RESOLUTION_LABEL } from '../../model/labels';
import type { RelatedBreach } from '../../model/types';
import './BreachList.css';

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
      {wide && (
        <li className="mn-inc-row mn-breaches-head" aria-hidden>
          <span>ID</span>
          <span>Title</span>
          <span>Device</span>
          <span>Resolution</span>
          <span>Open for</span>
          <span>Opened</span>
        </li>
      )}
      {breaches.map((breach) => (
        <li key={breach.id}>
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
