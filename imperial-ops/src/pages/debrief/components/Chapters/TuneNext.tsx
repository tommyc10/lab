/* Chapter four: where to spend the next hour. On the left, the places the gaps keep landing
 * (same device, same cause), ranked, each with its last twelve weeks. On the right, the petitioned
 * and inactive directives waiting on a decision, with what sanctioning each would explain that
 * nothing else does, and the breaches it would have touched. */

import { useRef, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { num, pct } from '../../../../lib/format';
import { systemName } from '../../data/mockData';
import { useFlip } from '../../hooks/useFlip';
import { CAUSE_LABEL, dayMonth } from '../../model/labels';
import type { Expect } from '../../model/expect';
import type { Focus } from '../../model/narrow';
import type { Replay } from '../../model/replay';
import { Sparkline } from '../charts/Sparkline';
import { Like, Lines, Mark } from '../Shapes';

const isPicked = (f: Focus | null, kind: 'gap' | 'source', id: string) => !!f && f.kind === kind && (f.kind === 'gap' ? f.key : f.kind === 'source' ? f.id : '') === id;

const GapsHeading = () => (
  <h3 className="ol-ch-h">Gaps to cover</h3>
);
const WaitingHeading = () => (
  <h3 className="ol-ch-h">Directives waiting</h3>
);
const NoneWaiting = () => <p className="ol-empty">No petitioned or inactive directives in this scope.</p>;

export function TuneNext({ r, focus, onFocus }: { r: Replay; focus: Focus | null; onFocus: (f: Focus | null) => void }) {
  const gapRef = useRef<HTMLOListElement>(null);
  const hypoRef = useRef<HTMLUListElement>(null);
  useFlip(gapRef, r.gaps.map((g) => g.key).join());
  useFlip(hypoRef, r.hypothetical.map((h) => h.id).join());
  const none = r.verdicts.none;
  const held = r.gaps.reduce((n, g) => n + g.count, 0);
  const all = r.scope.systemId === 'all';

  return (
    <div className="ol-ch">
      <header className="ol-ch-sum">
        <p>
          <b className="ol-fade">{num(none)}</b> closed by hand with nothing to explain them.{' '}
          {r.gaps.length > 0 && (
            <span className="ol-fade">
              The top {num(r.gaps.length)} spots hold <b>{num(held)}</b> of them, {pct(none ? held / none : 0)}.
            </span>
          )}
        </p>
      </header>

      <div className="ol-tune">
        <section className="ol-tune-col" aria-label="Gaps to cover">
          <GapsHeading />
          {r.gaps.length === 0 ? (
            <p className="ol-empty">Everything closed by hand here is explained or unknown. No gaps to tune.</p>
          ) : (
            <ol className="ol-gaps" ref={gapRef} style={{ '--rows': Math.ceil(r.gaps.length / 2) } as CSSProperties}>
              {r.gaps.map((g, i) => {
                const on = isPicked(focus, 'gap', g.key);
                return (
                  <li key={g.key} data-flip={g.key} className="ol-fade" style={{ '--i': i } as CSSProperties}>
                    <button className="ol-gap" data-picked={on || undefined} aria-pressed={on} onClick={() => onFocus(on ? null : { kind: 'gap', key: g.key })}>
                      <span className="ol-gap-main">
                        <span className="ol-gap-title">
                          <code>{g.device}</code>
                          <span className="mn-truncate">{CAUSE_LABEL[g.cause]}</span>
                        </span>
                        <span className="ol-gap-meta">
                          {all && <span className="mn-truncate">{systemName(g.systemId)}</span>}
                          <span>Last {dayMonth(g.lastAt)}</span>
                          {g.breaches > 0 && (
                            <span className="ol-bad">
                              {num(g.breaches)} {g.breaches === 1 ? 'breach' : 'breaches'}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="ol-gap-spark">
                        <Sparkline values={g.weekly} label={`${g.device}, last 12 weeks`} />
                      </span>
                      <b className="ol-gap-num">{num(g.count)}</b>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="ol-tune-col" aria-label="Directives waiting on a decision">
          <WaitingHeading />
          {r.hypothetical.length === 0 ? (
            <NoneWaiting />
          ) : (
            <ul className="ol-hypos" ref={hypoRef}>
              {r.hypothetical.map((h, i) => {
                const on = isPicked(focus, 'source', h.id);
                return (
                  <li key={h.id} data-flip={h.id} className="ol-hypo" data-picked={on || undefined} style={{ '--i': i } as CSSProperties}>
                    <button className="ol-hypo-main ol-fade" aria-pressed={on} onClick={() => onFocus(on ? null : { kind: 'source', id: h.id })}>
                      <span className="ol-hypo-name">{h.name}</span>
                      <span className="ol-hypo-figs">
                        <span>{h.status === 'petitioned' ? 'Petitioned' : 'Inactive'}</span>
                        <span>Would explain {num(h.only)} more</span>
                        {h.breaches > 0 && (
                          <span className="ol-bad">
                            Would hide {num(h.breaches)} {h.breaches === 1 ? 'breach' : 'breaches'}
                          </span>
                        )}
                      </span>
                    </button>
                    <a className="mn-icon-btn ol-hypo-link" href={`#/directives/${h.id}`} aria-label={`Decide ${h.id} in Directives`} title="Decide in Directives">
                      <ArrowUpRight size={14} />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** The replay keeps the top eight. */
const GAPS = 8;

/** The gaps, and a row for every directive waiting in scope. */
export function TuneSkeleton({ expect: { scope, hypothetical, digits } }: { expect: Expect }) {
  return (
    <div className="ol-ch" inert>
      <header className="ol-ch-sum">
        <p>
          <b><Like>{digits('none')}</Like></b> closed by hand with nothing to explain them.{' '}
          <Like>The top 0 spots hold 000 of them, 00%.</Like>
        </p>
      </header>
      <div className="ol-tune">
        <section className="ol-tune-col">
          <GapsHeading />
          <ol className="ol-gaps" style={{ '--rows': GAPS / 2 } as CSSProperties}>
            {Array.from({ length: GAPS }, (_, i) => (
              <li key={i}>
                <div className="ol-gap">
                  <span className="ol-gap-main">
                    <span className="ol-gap-title">
                      <code>
                        <Word w={`${Math.round(spread(i, 10, 15))}ch`} />
                      </code>
                      <span className="mn-truncate">
                        <Word w={`${spread(i + 3, 4.5, 7)}em`} />
                      </span>
                    </span>
                    <span className="ol-gap-meta">
                      {scope.systemId === 'all' && (
                        <span>
                          <Word w={`${spread(i, 5, 8)}em`} />
                        </span>
                      )}
                      <span>
                        <Like>Last 00 Sept</Like>
                      </span>
                      <span>
                        <Like>0 breaches</Like>
                      </span>
                    </span>
                  </span>
                  <span className="ol-gap-spark">
                    <span className="mn-skel ol-spark-skel" />
                  </span>
                  <b className="ol-gap-num">
                    <Like>00</Like>
                  </b>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="ol-tune-col">
          <WaitingHeading />
          {hypothetical === 0 ? (
            <NoneWaiting />
          ) : (
            <ul className="ol-hypos">
              {Array.from({ length: hypothetical }, (_, i) => (
                <li key={i} className="ol-hypo">
                  <div className="ol-hypo-main">
                    <span className="ol-hypo-name">
                      <Lines chars={Math.round(spread(i, 36, 48))} />
                    </span>
                    <span className="ol-hypo-figs">
                      <Like>Petitioned Would explain 0 more Would hide 0 breaches</Like>
                    </span>
                  </div>
                  <span className="mn-icon-btn ol-hypo-link">
                    <Mark size={14} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
