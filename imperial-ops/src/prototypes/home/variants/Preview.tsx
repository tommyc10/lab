/* Preview: the pages as a big, quiet menu on the left. Whichever one you're on, the right half
 * says how it is and what happened there lately, before you go. */

import { useState } from 'react';
import { GREETING, OVERALL, PAGES, PAGE_KEYS, open } from '../data';
import { useKeys } from '../useKeys';
import { Summary } from '../Summary';

export function Preview() {
  const [at, setAt] = useState(0);
  const p = PAGES[at]!;
  const step = (by: number) => setAt((i) => Math.max(0, Math.min(PAGES.length - 1, i + by)));
  useKeys({ ...PAGE_KEYS, j: () => step(1), k: () => step(-1), ArrowDown: () => step(1), ArrowUp: () => step(-1), Enter: () => open(p) });

  return (
    <div className="hp-page hp-preview" data-arrive>
      <header className="hp-hello">
        <h1>{GREETING}</h1>
        <p>{OVERALL}</p>
      </header>
      <nav className="hp-menu" aria-label="Pages">
        {PAGES.map((item, i) => (
          <a key={item.id} href={item.href} data-at={i === at || undefined} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
            {item.label}
            <kbd>{item.key}</kbd>
          </a>
        ))}
      </nav>
      <section className="hp-lately" aria-live="polite" aria-label={`${p.label}, lately`}>
        <p className="hp-lately-sum">
          <Summary page={p} />
        </p>
        <ol>
          {p.recent.map((r) => (
            <li key={r.what}>
              <time>{r.when}</time>
              <span>{r.what}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
