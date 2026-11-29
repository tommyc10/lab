/* Pulse: time is the picture. The figure and the one thing waiting on top, then the hour as a
 * grid: a row per crew, a column per five minutes, each cell as bright as the pages it sent.
 * It's what the globe was for (where is the chatter?), drawn so it can be read. */

import { useState } from 'react';
import { num } from '../../../lib/format';
import { clockFace, dayFace, plural, TONE_COLOR } from '../../../pages/bridge/model/station';
import { CURRENT_USER } from '../../../pages/directives/data/mockData';
import { bucketStart, firstOf, greeting, crewTag, hourSeries, openLabel, useCursor, type VariantProps } from '../shared';

export function Pulse({ data }: VariantProps) {
  const { counts, queue, crews, now } = data;
  const { index, need, setAt } = useCursor(queue);
  const [tip, setTip] = useState<{ g: number; b: number } | null>(null);
  const series = hourSeries(crews);
  const peakHailed = Math.max(1, ...crews.flatMap((g) => g.buckets.map((b) => b.hailed)));
  const peakTotal = Math.max(1, ...crews.flatMap((g) => g.buckets.map((b) => b.total)));
  const peakSeries = Math.max(1, ...series.map((s) => s.total));
  const shown = tip && crews[tip.g];
  const cell = tip && shown?.buckets[tip.b];

  return (
    <div className="pv-scroll">
      <div className="pv-pulse">
        <div className="pv-pulse-top pv-arrive">
          <div>
            <p className="pv-meta">
              {dayFace(now)} <span className="mn-mono">{clockFace(now)}</span> · {greeting(now, CURRENT_USER)}
            </p>
            <div className="pv-pulse-fig">
              <a className="pv-hero" href="#/signals">
                {num(counts.hailed)}
              </a>
              <p className="pv-lead">
                reached an officer this hour, out of <b>{num(counts.total)}</b>. Directives hid <b>{num(counts.hidden)}</b>, and <b>{num(counts.folded)}</b> joined open breaches.
              </p>
            </div>
          </div>

          {need && (
            <a className="pv-card pv-next" href={need.href}>
              <span className="pv-meta">
                {queue.length === 1 ? 'One thing is waiting on you' : `${index + 1} of ${queue.length} waiting on you`}
              </span>
              <span className="pv-next-title">
                <i className="pv-dot" style={{ background: TONE_COLOR[need.tone] }} aria-hidden />
                {need.title}
              </span>
              <span className="pv-row-why">{need.why}</span>
              <span className="pv-keys">
                <span>
                  <kbd>J</kbd> <kbd>K</kbd> Next
                </span>
                <span>
                  <kbd>↵</kbd> {openLabel(need)}
                </span>
              </span>
            </a>
          )}
        </div>

        <section className="pv-grid-wrap pv-arrive" onMouseLeave={() => setTip(null)}>
          <div className="pv-grid-head">
            <h2 className="pv-section">The hour, group by crew</h2>
            <p className="pv-meta">{cell && shown ? `${shown.crew.name} · ${bucketStart(now, tip.b)} · ${plural(cell.hailed, 'hail')} from ${plural(cell.total, 'signal')}` : 'Brighter means more hails. Point at a cell.'}</p>
          </div>

          <div className="pv-grid">
            <span />
            <div className="pv-grid-spark" aria-hidden>
              {series.map((s, i) => (
                <span key={i} style={{ transform: `scaleY(${s.total / peakSeries})` }}>
                  <span style={{ transform: `scaleY(${s.total ? s.hailed / s.total : 0})` }} />
                </span>
              ))}
            </div>
            <span />

            {crews.map((g, gi) => {
              const tag = crewTag(g);
              const on = need?.crewId === g.crew.id;
              const first = firstOf(queue, g.crew.id);
              return (
                <div className="pv-grid-row" key={g.crew.id} data-selected={on || undefined} onClick={() => first >= 0 && setAt(first)}>
                  <span className="pv-grid-name">
                    <span className="pv-truncate">{g.crew.name}</span>
                    {tag.tone && <i className="pv-dot" style={{ background: TONE_COLOR[tag.tone] }} title={tag.label} />}
                  </span>
                  <span className="pv-grid-cells">
                    {g.buckets.map((b, bi) => (
                      <span
                        key={bi}
                        className="pv-cell"
                        data-on={tip?.g === gi && tip.b === bi ? '' : undefined}
                        style={{ '--hailed': b.hailed / peakHailed, '--total': b.total / peakTotal } as React.CSSProperties}
                        onMouseEnter={() => setTip({ g: gi, b: bi })}
                      />
                    ))}
                  </span>
                  <span className="pv-grid-sum">
                    <b>{num(g.hailed)}</b> / {num(g.total)}
                  </span>
                </div>
              );
            })}

            <span />
            <div className="pv-axis">
              <span>{bucketStart(now, 0)}</span>
              <span>{bucketStart(now, 3)}</span>
              <span>{bucketStart(now, 6)}</span>
              <span>{bucketStart(now, 9)}</span>
              <span>Now</span>
            </div>
            <span className="pv-meta pv-grid-sum">pages / signals</span>
          </div>
        </section>
      </div>
    </div>
  );
}
