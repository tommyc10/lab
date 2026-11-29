/* When a pattern's breaches came in last night, 22:00 to 06:00: one dot per breach at the
 * minute it arrived, stacked where they crowd. A thin night is a few dots rather than a bar
 * chart with holes in it. The ones a person had to work are red, because they are the pages
 * the directive would hide. Hover a dot for the breach. */

import { useLayoutEffect, useRef, useState } from 'react';
import { RESOLUTION_LABEL } from '../../model/labels';
import { isReal, nightClock, type NightBreach } from '../../model/suggestions';
import './NightSwarm.css';

const NIGHT = 480;
const HOURS = [0, 120, 240, 360, 480];
const DOT = 8;
const STEP = DOT + 2;

export function NightSwarm({ breaches }: { breaches: NightBreach[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Measured before the first paint, so the dots never show a frame in the wrong place.
    setWidth(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One column per dot's width; a dot takes the next free place in its column. Chatter goes in
  // first, so a dot that needed a person sits on top of its stack, where it is seen.
  const cols = Math.max(1, Math.floor(width / STEP));
  const colWidth = width / cols;
  const levels: number[] = Array(cols).fill(0);
  const dots = [...breaches]
    .sort((a, b) => Number(isReal(a.resolution)) - Number(isReal(b.resolution)) || a.minute - b.minute)
    .map((breach) => {
      const col = Math.min(cols - 1, Math.floor((breach.minute / NIGHT) * cols));
      return { breach, x: (col + 0.5) * colWidth, level: levels[col]++, real: isReal(breach.resolution) };
    });
  const height = Math.max(4, ...levels) * STEP + 4;
  const real = dots.filter((d) => d.real).length;
  const tip = dots.find((d) => d.breach.id === hover);

  return (
    <div className="mn-ns">
      <div
        className="mn-ns-plot"
        ref={ref}
        style={{ height }}
        role="img"
        aria-label={`${breaches.length} breaches through the night, one dot each${real ? `, ${real} that needed a person` : ''}`}
        onPointerLeave={() => setHover(null)}
      >
        {HOURS.slice(1, -1).map((m) => (
          <span key={m} className="mn-ns-hour" style={{ left: `${(m / NIGHT) * 100}%` }} />
        ))}
        {width > 0 &&
          dots.map((d) => (
            <span
              key={d.breach.id}
              className="mn-ns-dot"
              data-real={d.real || undefined}
              data-hover={hover === d.breach.id || undefined}
              style={{ transform: `translate(${d.x - DOT / 2}px, ${-(d.level * STEP) - DOT - 2}px)` }}
              onPointerEnter={() => setHover(d.breach.id)}
            />
          ))}
        {tip && <Tip breach={tip.breach} x={tip.x} y={height - tip.level * STEP - DOT / 2 - 2} flip={tip.x > width * 0.6} />}
      </div>
      <div className="mn-ns-axis" aria-hidden>
        {HOURS.map((m) => (
          <span key={m} style={{ left: `${(m / NIGHT) * 100}%` }}>
            {nightClock(m)}
          </span>
        ))}
      </div>
      <div className="mn-ns-legend">
        <span>
          <i />
          {breaches.length - real} needed no one
        </span>
        {real > 0 && (
          <span data-real>
            <i />
            <b>{real}</b> needed a person
          </span>
        )}
      </div>
    </div>
  );
}

function Tip({ breach, x, y, flip }: { breach: NightBreach; x: number; y: number; flip: boolean }) {
  return (
    <div className="mn-ns-tip" data-flip={flip || undefined} style={{ left: x, top: y }}>
      <div className="mn-ns-tip-title">
        <span className="mn-mono">{breach.id}</span> · {nightClock(breach.minute)}
      </div>
      <div>{breach.device}</div>
      <div data-real={isReal(breach.resolution) || undefined}>
        {RESOLUTION_LABEL[breach.resolution]} · open {breach.minutesOpen} min
      </div>
    </div>
  );
}
