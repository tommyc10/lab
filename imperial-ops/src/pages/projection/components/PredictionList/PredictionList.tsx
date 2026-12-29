/* What's coming, soonest first: each pattern from the debrief, projected to the days it's
 * due, with how likely it is and what to do before then. The evidence
 * is how often it has come round before. */

import { forwardRef, type CSSProperties } from 'react';
import { Word, spread } from '../../../../components/Skeleton';
import { pct } from '../../../../lib/format';
import { systemName } from '../../../debrief/data/mockData';
import type { Prediction } from '../../model/types';
import { CONFIDENT, chanceWords } from '../../../debrief/components/PatternList/PatternList';
import './PredictionList.css';

const part = (date: string, opts: Intl.DateTimeFormatOptions) => new Date(date).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });

export const PredictionList = forwardRef<
  HTMLDivElement,
  {
    predictions: Prediction[];
    flashId: string | null;
    lit: string | null;
    onLight: (id: string | null) => void;
  }
>(function PredictionList({ predictions, flashId, lit, onLight }, ref) {
  if (predictions.length === 0) {
    return <p className="ol-empty">Nothing the history repeats is due in this horizon. Try eight weeks, or all systems.</p>;
  }
  return (
    <div className="ol-preds" ref={ref} onPointerLeave={() => onLight(null)}>
      {predictions.map((p, i) => {
        const { pattern } = p.evidence;
        return (
          <article
            key={p.id}
            className="ol-pred"
            data-flash={flashId === pattern.id || undefined}
            data-lit={lit === p.id || undefined}
            data-pattern={pattern.id}
            style={{ '--i': i } as CSSProperties}
            onPointerEnter={() => onLight(p.id)}
          >
            <div className="ol-pred-date" aria-label={part(p.next, { weekday: 'long', day: 'numeric', month: 'long' })}>
              <span>{part(p.next, { weekday: 'short' })}</span>
              <b>{part(p.next, { day: 'numeric' })}</b>
              <span>{part(p.next, { month: 'short' })}</span>
            </div>
            <div className="ol-pred-main">
              <div className="ol-pred-title">
                <span>{pattern.title}</span>
              </div>
              <div className="ol-pred-meta mn-truncate">
                {systemName(pattern.systemId)} · {chanceWords(pattern, p.evidence.hits, p.evidence.chances)}
              </div>
            </div>
            <div className="ol-pred-action">{pattern.action}</div>
            <div className="ol-pred-side">
              <b data-low={p.likelihood < CONFIDENT || undefined}>{pct(p.likelihood)}</b>
              {p.likelyBreach && <span className="ol-bad">Likely breach</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
});

/** Predictions on their way: a real card's own lines, each a shape. How many are due isn't known, so
 *  there are enough to fill the column. */
export function PredictionListSkeleton({ count }: { count: number }) {
  return (
    <div className="ol-preds" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div className="ol-pred" key={i}>
          <div className="ol-pred-date">
            <span>
              <Word w={22} />
            </span>
            <b>
              <Word w={18} />
            </b>
            <span>
              <Word w={24} />
            </span>
          </div>
          <div className="ol-pred-main">
            <div className="ol-pred-title">
              <Word w={spread(i, 200, 260)} />
            </div>
            <div className="ol-pred-meta mn-truncate">
              <Word w={spread(i + 3, 120, 220)} />
            </div>
          </div>
          <div className="ol-pred-action">
            <Word w={spread(i + 5, 220, 300)} />
          </div>
          <div className="ol-pred-side">
            <b>
              <Word w={30} />
            </b>
          </div>
        </div>
      ))}
    </div>
  );
}
