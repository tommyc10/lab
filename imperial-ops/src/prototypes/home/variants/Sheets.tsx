/* Sheets: the pages stand side by side like sheets of paper, full height. The one you point at
 * slides open to show what's been going on there; the others keep a word each. */

import { useState, type CSSProperties } from 'react';
import { PAGES } from '../data';
import { Hello } from '../Hello';
import { Summary } from '../Summary';

export function Sheets() {
  // Opens on the page with something worth noticing.
  const [at, setAt] = useState(() => Math.max(0, PAGES.findIndex((p) => p.flag)));
  return (
    <div className="hp-page" data-arrive>
      <Hello />
      <nav className="hp-sheets" aria-label="Pages, and what happened there lately">
        {PAGES.map((p, i) => (
          <a
            key={p.id}
            className="hp-sheet"
            href={p.href}
            data-open={i === at || undefined}
            style={{ '--i': i, '--after': i > at ? 1 : 0 } as CSSProperties}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
          >
            <strong>{p.label}</strong>
            <span className="hp-short">{p.short}</span>
            <span className="hp-inside">
              <Summary page={p} />
              <span className="hp-recent">
                {p.recent.map((r) => (
                  <span key={r.what}>
                    <time>{r.when}</time>
                    {r.what}
                  </span>
                ))}
              </span>
            </span>
          </a>
        ))}
      </nav>
    </div>
  );
}
