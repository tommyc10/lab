/* Columns: the four pages that change through the day side by side, each with its last few
 * events. The three that change slowly sit under them with a sentence each. */

import { GREETING, OVERALL, PAGES, PAGE_KEYS, TODAY } from '../data';
import { useKeys } from '../useKeys';
import { Summary } from '../Summary';

export function Columns() {
  useKeys(PAGE_KEYS);
  return (
    <div className="hp-page hp-columns" data-arrive>
      <header className="hp-hello">
        <h1>{GREETING}</h1>
        <p>{OVERALL}</p>
        <time>{TODAY}</time>
      </header>
      <nav className="hp-cols" aria-label="Pages, and what happened there lately">
        {PAGES.slice(0, 4).map((p) => (
          <a key={p.id} className="hp-col" href={p.href}>
            <strong>
              {p.label} <kbd>{p.key}</kbd>
            </strong>
            <Summary page={p} />
            <ol>
              {p.recent.map((r) => (
                <li key={r.what}>
                  <time>{r.when}</time>
                  {r.what}
                </li>
              ))}
            </ol>
          </a>
        ))}
      </nav>
      <nav className="hp-cols" data-quiet aria-label="More pages">
        {PAGES.slice(4).map((p) => (
          <a key={p.id} className="hp-col" href={p.href}>
            <strong>
              {p.label} <kbd>{p.key}</kbd>
            </strong>
            <Summary page={p} />
          </a>
        ))}
      </nav>
    </div>
  );
}
