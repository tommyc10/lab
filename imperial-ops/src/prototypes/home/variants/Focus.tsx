/* Focus: one decision at a time, settled here. The evidence is a sentence and three facts, the
 * reason is already written from them, and the button the evidence points to is the white one. */

import { useState, type MouseEvent } from 'react';
import { Pencil } from 'lucide-react';
import { DECISIONS, PLANNED, hhmm, type Decision } from '../data';
import { useKeys } from '../useKeys';

type Settled = { id: string; choice: 'yes' | 'no' };

export function Focus() {
  const [order, setOrder] = useState(DECISIONS.map((d) => d.id));
  const [settled, setSettled] = useState<Settled[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  // Moved on with the pointer, the next one arrives. With a key, it's simply there.
  const [arrive, setArrive] = useState(true);

  const waiting = order.filter((id) => !settled.some((s) => s.id === id));
  const now = DECISIONS.find((d) => d.id === waiting[0]);
  const last = settled.at(-1);
  const lastText = last && DECISIONS.find((d) => d.id === last.id)!.done[last.choice];
  const reason = now ? (reasons[now.id] ?? now.reason) : '';
  const ready = reason.trim().length >= 12;

  const settle = (choice: 'yes' | 'no', pointer = false) => {
    if (!now || !ready) return;
    setArrive(pointer);
    setSettled((s) => [...s, { id: now.id, choice }]);
  };
  const later = (pointer = false) => {
    if (!now || waiting.length < 2) return;
    setArrive(pointer);
    setOrder((o) => [...o.filter((id) => id !== now.id), now.id]);
  };
  const undo = (pointer = false) => {
    if (!last) return;
    setArrive(pointer);
    setSettled((s) => s.slice(0, -1));
    setOrder((o) => [last.id, ...o.filter((id) => id !== last.id)]);
  };

  useKeys({ y: () => settle('yes'), n: () => settle('no'), l: () => later(), u: () => undo() });

  const byPointer = (e: MouseEvent) => e.detail > 0;
  const button = (d: Decision, choice: 'yes' | 'no') => (
    <button className="mn-btn" data-variant={d.advice === choice ? 'primary' : undefined} disabled={!ready} onClick={(e) => settle(choice, byPointer(e))}>
      {d[choice]} <kbd>{choice === 'yes' ? 'Y' : 'N'}</kbd>
    </button>
  );
  const next = PLANNED.find((p) => p.id === 'p4')!;

  return (
    <div className="hp-focus">
      <div className="hp-focus-main" aria-live="polite">
        {now ? (
          <article key={now.id} className="hp-arrive" data-arrive={arrive || undefined}>
            <p className="hp-meta">{now.kind}</p>
            <h1 className="hp-title">{now.ask}</h1>
            <p className="hp-lead">{now.why}</p>
            <dl className="hp-facts">
              {now.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd data-bad={f.bad || undefined}>{f.value}</dd>
                </div>
              ))}
            </dl>
            <label className="hp-reason">
              <span>Reason</span>
              <input value={reason} onChange={(e) => setReasons((r) => ({ ...r, [now.id]: e.target.value }))} />
              <Pencil size={13} aria-hidden />
            </label>
            <div className="hp-actions">
              {now.advice === 'yes' ? [button(now, 'yes'), button(now, 'no')].map((b, i) => <span key={i}>{b}</span>) : [button(now, 'no'), button(now, 'yes')].map((b, i) => <span key={i}>{b}</span>)}
              {waiting.length > 1 && (
                <button className="mn-btn mn-btn-ghost" onClick={(e) => later(byPointer(e))}>
                  Later <kbd>L</kbd>
                </button>
              )}
              <a className="hp-link" href={now.href}>
                All the evidence
              </a>
            </div>
          </article>
        ) : (
          <article key="clear" className="hp-arrive" data-arrive={arrive || undefined}>
            <h1 className="hp-title">Nothing is waiting on you.</h1>
            <p className="hp-lead">
              Next up is the {next.name.toLowerCase()} at {hhmm(next.from)}. It runs every evening and needs nothing from you.
            </p>
          </article>
        )}
      </div>
      <footer className="hp-focus-foot">
        <span>{waiting.length > 1 ? `${waiting.length - 1} more after this` : waiting.length === 1 ? 'The last one' : ''}</span>
        {lastText && (
          <span>
            {lastText}{' '}
            <button className="mn-link" onClick={(e) => undo(byPointer(e))}>
              Undo
            </button>
          </span>
        )}
      </footer>
    </div>
  );
}
