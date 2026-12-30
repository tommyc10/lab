/* How long a directive turned on stays on: ongoing, a few hours from now, the weekend, or between two
 * times picked here. A sentence under the choice says exactly when it runs, so "Weekend" is never
 * a guess. The arithmetic lives in model/window.ts; the state in useDecision. */

import { useState, type KeyboardEvent } from 'react';
import { NOW } from '../../../../lib/clock';
import type { Decision } from '../../hooks/useDecision';
import { SPANS, lengthOf, startsLater, toField, when } from '../../model/window';
import './WindowField.css';

export function WindowField({ decision }: { decision: Decision }) {
  const { span, setSpan, picked, setPicked, directiveWindow: w, applying } = decision;
  const error = decision.check?.errors.window;
  // Picked with the pointer, the custom times come down from the choice; with a key they're simply there.
  const [byPointer, setByPointer] = useState(false);

  // A radio crew: the arrow keys move the choice, as they would between radio buttons.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = SPANS[(SPANS.findIndex((s) => s.value === span) + step + SPANS.length) % SPANS.length].value;
    setByPointer(false);
    setSpan(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-span="${next}"]`)?.focus();
  };

  return (
    <div className="mn-window" data-applying={applying || undefined}>
      <span className="mn-window-label" id="mn-window-label">
        How long
      </span>
      <div className="mn-window-seg mn-tabs" role="radiogroup" aria-labelledby="mn-window-label" onKeyDown={onKeyDown}>
        {SPANS.map((s) => (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={span === s.value}
            tabIndex={span === s.value ? 0 : -1}
            className="mn-tab"
            data-span={s.value}
            data-active={span === s.value || undefined}
            disabled={applying}
            onClick={(e) => {
              setByPointer(e.detail > 0);
              setSpan(s.value);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {span === 'custom' && (
        <div className="mn-window-times" data-animate={byPointer || undefined}>
          <label>
            <span>Starts</span>
            <input type="datetime-local" value={picked.start} min={toField(NOW)} disabled={applying} onChange={(e) => setPicked({ ...picked, start: e.target.value })} />
          </label>
          <label>
            <span>Ends</span>
            <input
              type="datetime-local"
              value={picked.end}
              min={picked.start}
              disabled={applying}
              aria-invalid={!!error || undefined}
              onChange={(e) => setPicked({ ...picked, end: e.target.value })}
            />
          </label>
        </div>
      )}

      <p className="mn-window-says" aria-live="polite">
        {error ? (
          <span className="mn-bad">{error}</span>
        ) : !w ? (
          'Silences until someone turns it off.'
        ) : startsLater(w, NOW) ? (
          <>
            Off until <b>{when(w.start, NOW)}</b>, then silences to <b>{when(w.end, NOW)}</b> ({lengthOf(w)}) and turns itself off.
          </>
        ) : (
          <>
            Silences from now to <b>{when(w.end, NOW)}</b> ({lengthOf(w)}), then turns itself off.
          </>
        )}
      </p>
    </div>
  );
}
