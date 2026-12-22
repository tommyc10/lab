/* The days ahead, as a calendar: each day shaded by how busy it should be, and marked with a
 * dot for every prediction due (red when the pattern tends to become a breach). Hovering
 * a day lights its predictions in the list beside it, and hovering a prediction lights its days. */

import { useState, type CSSProperties } from 'react';
import { Word } from '../../../../components/Skeleton';
import { num } from '../../../../lib/format';
import { DAY, TODAY, WEEKDAYS, plural, weekdayDate } from '../../../debrief/model/labels';
import { useSize } from '../../../debrief/hooks/useSize';
import type { DayRisk, Prediction } from '../../model/types';
import { Tip } from '../../../debrief/components/charts/Tip';
import './RiskCalendar.css';

const Weekdays = () => (
  <div className="ol-cal-head" aria-hidden>
    {WEEKDAYS.map((d) => (
      <span key={d}>{d}</span>
    ))}
  </div>
);

const Key = () => (
  <div className="ol-cal-foot" aria-hidden>
    <span className="ol-cal-scale">
      {[0, 1, 2, 3, 4].map((l) => (
        <i key={l} data-level={l} />
      ))}
    </span>
    Busier
    <span className="ol-cal-key">
      <i /> Prediction
    </span>
    <span className="ol-cal-key">
      <i data-breach /> Likely breach
    </span>
  </div>
);

export function RiskCalendar({
  days,
  predictions,
  lit,
  onLight,
}: {
  days: DayRisk[];
  predictions: Prediction[];
  /** The prediction being hovered, here or in the list. */
  lit: string | null;
  onLight: (id: string | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const byId = new Map(predictions.map((p) => [p.id, p]));
  const day = hover === null ? null : days[hover];
  const rows = days.length / 7;
  const [gridRef, grid] = useSize<HTMLDivElement>();

  return (
    <div className="ol-cal">
      <Weekdays />
      <div
        className="ol-cal-grid"
        ref={gridRef}
        style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
        onPointerLeave={() => {
          setHover(null);
          onLight(null);
        }}
      >
        {days.map((d, i) => {
          const date = new Date(d.date);
          const isLit = lit !== null && d.predictions.includes(lit);
          return (
            <div
              key={d.date}
              className="ol-cal-day ol-fade"
              tabIndex={0}
              data-level={d.level}
              data-today={i === 0 || undefined}
              data-lit={isLit || undefined}
              style={{ '--i': i } as CSSProperties}
              aria-label={`${weekdayDate(d.date)}: about ${num(d.expected)} dispatches${d.predictions.length ? `, ${d.predictions.length} ${plural(d.predictions.length, 'prediction')} due` : ''}`}
              onPointerEnter={() => {
                setHover(i);
                onLight(d.predictions[0] ?? null);
              }}
              onFocus={() => {
                setHover(i);
                onLight(d.predictions[0] ?? null);
              }}
              onBlur={() => {
                setHover(null);
                onLight(null);
              }}
            >
              <span className="ol-cal-date">{date.getUTCDate()}</span>
              <span className="ol-cal-n">{num(d.expected)}</span>
              {d.predictions.length > 0 && (
                <span className="ol-cal-marks" aria-hidden>
                  {d.predictions.map((id) => (
                    <i key={id} data-breach={byId.get(id)?.likelyBreach || undefined} />
                  ))}
                </span>
              )}
            </div>
          );
        })}
        {day && hover !== null && (
          <Tip
            x={(((hover % 7) + 0.5) / 7) * grid.width}
            y={Math.floor(hover / 7) * (grid.height / rows) + 4}
            flip={hover % 7 >= 4}
            title={weekdayDate(day.date)}
            rows={[
              { value: num(day.expected), label: 'Dispatches expected' },
              ...day.predictions.map((id) => {
                const p = byId.get(id)!;
                return { tone: p.likelyBreach ? 'var(--red)' : 'var(--tone-1)', value: `${Math.round(p.likelihood * 100)}%`, label: p.evidence.pattern.title };
              }),
            ]}
          />
        )}
      </div>
      <Key />
    </div>
  );
}

/** The days ahead before anything is known about them. The dates themselves are certain, so they're
 *  real; each day's count is a shape and its shade waits. */
export function RiskCalendarSkeleton({ horizon }: { horizon: number }) {
  return (
    <div className="ol-cal" aria-hidden>
      <Weekdays />
      <div className="ol-cal-grid" style={{ gridTemplateRows: `repeat(${horizon}, minmax(0, 1fr))` }}>
        {Array.from({ length: horizon * 7 }, (_, i) => (
          <div key={i} className="ol-cal-day" data-today={i === 0 || undefined}>
            <span className="ol-cal-date">{new Date(TODAY + i * DAY).getUTCDate()}</span>
            <span className="ol-cal-n">
              {/* Weekends are quiet: one digit, not two. */}
              <Word w={i % 7 > 4 ? 7.5 : 15} />
            </span>
          </div>
        ))}
      </div>
      <Key />
    </div>
  );
}
