/* Catch up: what changed since you were last here, newest first, as sentences. Each opens in
 * place. Marking it read empties the page until something else changes. */

import { useState } from 'react';
import { CHANGES } from '../data';
import { useKeys } from '../useKeys';

const ALL = CHANGES.flatMap((d) => d.items);

export function CatchUp() {
  const [open, setOpen] = useState<string | null>(null);
  const [at, setAt] = useState(-1);
  const [read, setRead] = useState(false);
  const shown = read ? CHANGES.map((d) => ({ ...d, items: d.items.filter((c) => c.open) })).filter((d) => d.items.length) : CHANGES;
  const flat = shown.flatMap((d) => d.items);
  const step = (by: number) => {
    const next = Math.max(0, Math.min(flat.length - 1, at + by));
    setAt(next);
    setOpen(flat[next]!.id);
  };
  const markRead = () => {
    setRead(true);
    setOpen(null);
    setAt(-1);
  };
  useKeys({ j: () => step(1), k: () => step(-1), ArrowDown: () => step(1), ArrowUp: () => step(-1), Escape: () => setOpen(null), m: markRead });

  const stillOpen = ALL.filter((c) => c.open).length;
  return (
    <div className="hp-scroll">
      <article className="hp-catch hp-arrive" data-arrive>
        <p className="hp-meta">{read ? 'Up to date, 14:20' : 'Since Friday, 17:40'}</p>
        <h1 className="hp-title">{read ? 'You’re up to date.' : 'It was a quiet weekend.'}</h1>
        <p className="hp-lead">
          {read ? 'These two are still open, so they stay here until someone settles them.' : `One incident, already closed. ${stillOpen === 2 ? 'Two' : stillOpen} things from today still need someone.`}
        </p>
        {shown.map((day) => (
          <section key={day.day} className="hp-day">
            <h2>{day.day}</h2>
            <ul>
              {day.items.map((c) => (
                <li key={c.id} data-open={open === c.id || undefined}>
                  <button
                    className="hp-change"
                    aria-expanded={open === c.id}
                    onClick={() => {
                      setOpen(open === c.id ? null : c.id);
                      setAt(flat.indexOf(c));
                    }}
                  >
                    <time>{c.time}</time>
                    <span>{c.what}</span>
                    {c.open && <em>Open</em>}
                  </button>
                  {open === c.id && (
                    <div className="hp-more">
                      <p>{c.more}</p>
                      <a className="hp-link" href={c.href}>
                        {c.link}
                      </a>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!read && (
          <button className="mn-btn hp-read" onClick={markRead}>
            Mark as read <kbd>M</kbd>
          </button>
        )}
      </article>
    </div>
  );
}
