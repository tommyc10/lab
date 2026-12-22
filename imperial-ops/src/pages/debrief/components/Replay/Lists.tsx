/* Why the replay couldn't tell, so nobody reads an unknown as a miss: each reason with the
 * dispatches closed by hand it covers. A row narrows the dispatch dock to them. Shown in the Sources
 * chapter and in an extract's diagnostics. */

import type { CSSProperties, ReactNode } from 'react';
import { CircleDashed, CloudOff } from 'lucide-react';
import { num } from '../../../../lib/format';
import type { Expect } from '../../model/expect';
import type { UnknownReason } from '../../model/replay';
import { Like, Lines, Mark } from '../Shapes';

export type ListPick = { kind: 'source'; id: string } | { kind: 'gap'; key: string } | { kind: 'unknown'; key: string };

const picks = (picked: ListPick | null, kind: ListPick['kind'], id: string) =>
  !!picked && picked.kind === kind && (picked.kind === 'source' ? picked.id : picked.key) === id;

/* ---------- unknowns ---------- */

const AllChecked = () => <p className="ol-empty">The replay could check every dispatch closed by hand here.</p>;

const Caveat = ({ total, one }: { total: ReactNode; one?: boolean }) => (
  <p className="ol-caveat">
    <b>{total}</b> {one ? 'dispatch' : 'dispatches'} the replay couldn’t check. Unknown, not a miss: none of them count as unexplained.
  </p>
);

export function Unknowns({ reasons, total, picked, onPick }: { reasons: UnknownReason[]; total: number; picked: ListPick | null; onPick: (p: ListPick | null) => void }) {
  if (reasons.length === 0) return <AllChecked />;
  return (
    <div className="ol-list-wrap">
      <Caveat total={num(total)} one={total === 1} />
      <ul className="ol-list">
        {reasons.map((u, i) => {
          const on = picks(picked, 'unknown', u.key);
          return (
            <li key={u.key} className="ol-fade" style={{ '--i': i } as CSSProperties}>
              <button className="ol-row" data-picked={on || undefined} aria-pressed={on} onClick={() => onPick(on ? null : { kind: 'unknown', key: u.key })}>
                {u.verdict === 'unevaluable' ? <CircleDashed size={14} className="ol-row-icon" aria-label="Couldn’t evaluate" /> : <CloudOff size={14} className="ol-row-icon" aria-label="Unavailable" />}
                <span className="ol-row-main">
                  <span className="ol-row-title">
                    <span className="ol-wrap-2">{u.title}</span>
                  </span>
                  <span className="ol-row-meta ol-wrap-2">{u.detail}</span>
                </span>
                <span className="ol-row-num">
                  <b>{num(u.count)}</b>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A row for each thing the replay could trip on. */
export function UnknownsSkeleton({ unknowns, digits }: Expect) {
  if (unknowns.length === 0) return <AllChecked />;
  return (
    <div className="ol-list-wrap">
      <Caveat total={<Like>{digits('unknown')}</Like>} />
      <ul className="ol-list">
        {unknowns.map((kind, i) => (
          <li key={i}>
            <div className="ol-row">
              <Mark size={14} />
              <span className="ol-row-main">
                <span className="ol-row-title">
                  <span className="ol-wrap-2 ol-skel-fill">
                    <Lines chars={kind === 'unavailable' ? 35 : 42} />
                  </span>
                </span>
                <span className="ol-row-meta ol-wrap-2">
                  <Lines chars={kind === 'unavailable' ? 52 : 31} />
                </span>
              </span>
              <span className="ol-row-num">
                <b>
                  <Like>00</Like>
                </b>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
