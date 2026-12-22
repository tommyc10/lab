/* Day: the rest of today against the clock. Each piece of planned work is a line as long as it
 * lasts. The one you're on is explained beside it, with what to expect while it runs. */

import { useState, type CSSProperties } from 'react';
import { CLOCK, NOW_HOUR, PLANNED, TODAY, hhmm } from '../data';
import { useKeys } from '../useKeys';

const FROM = 12;
const TO = 24;
const HOURS = Array.from({ length: (TO - FROM) / 2 + 1 }, (_, i) => FROM + i * 2);
const at = (h: number) => `${((h - FROM) / (TO - FROM)) * 100}%`;

/** Work that overlaps sits side by side: each takes the first column that's free. */
const columns: number[] = [];
const PLACED = [...PLANNED]
  .sort((a, b) => a.from - b.from)
  .map((p) => {
    let column = columns.findIndex((end) => end <= p.from);
    if (column < 0) column = columns.length;
    columns[column] = p.to;
    return { ...p, column };
  });

export function Day() {
  const [picked, setPicked] = useState(0);
  const p = PLACED[picked]!;
  const step = (by: number) => setPicked((i) => Math.max(0, Math.min(PLACED.length - 1, i + by)));
  useKeys({ j: () => step(1), k: () => step(-1), ArrowDown: () => step(1), ArrowUp: () => step(-1), Enter: () => (location.hash = p.href) });

  const when = p.late ? 'Due to end 12:59, still open' : p.from <= NOW_HOUR ? `Running until ${hhmm(p.to)}` : `${hhmm(p.from)} to ${hhmm(p.to)}`;
  return (
    <div className="hp-dayview hp-arrive" data-arrive>
      <header>
        <p className="hp-meta">
          {TODAY}, {CLOCK}
        </p>
        <h1 className="hp-title">A calm afternoon, busier after six.</h1>
        <p className="hp-lead">One repair is running late. This evening the backups and a failover drill overlap for 15 minutes.</p>
      </header>
      <div className="hp-daygrid">
        <div className="hp-clock" style={{ '--cols': columns.length } as CSSProperties}>
          {HOURS.filter((h) => Math.abs(h - NOW_HOUR) > 0.6).map((h) => (
            <span key={h} className="hp-hour" style={{ top: at(h) }}>
              {hhmm(h)}
            </span>
          ))}
          <span className="hp-now" style={{ top: at(NOW_HOUR) }}>
            <b>Now</b>
          </span>
          <div className="hp-lanes">
            {PLACED.map((w, i) => (
              <button
                key={w.id}
                className="hp-work"
                aria-pressed={i === picked}
                data-late={w.late || undefined}
                style={{ top: at(w.from), height: `calc(${at(w.to)} - ${at(w.from)})`, '--col': w.column } as CSSProperties}
                onClick={() => setPicked(i)}
              >
                <span>{w.name}</span>
              </button>
            ))}
          </div>
        </div>
        <aside className="hp-expect" aria-live="polite">
          <p className="hp-meta" data-late={p.late || undefined}>
            {when}
          </p>
          <h2>{p.name}</h2>
          <p>{p.expect}</p>
          <a className="hp-link" href={p.href}>
            Open it
          </a>
        </aside>
      </div>
    </div>
  );
}
