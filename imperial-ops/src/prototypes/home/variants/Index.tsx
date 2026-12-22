/* Index: the greeting, then every page as one line across the whole screen: its name, how it
 * is, and the last thing that happened there. */

import { GREETING, OVERALL, PAGES, PAGE_KEYS, TODAY } from '../data';
import { useKeys } from '../useKeys';
import { Summary } from '../Summary';

export function Index() {
  useKeys(PAGE_KEYS);
  return (
    <div className="hp-page hp-index" data-arrive>
      <header className="hp-hello">
        <h1>{GREETING}</h1>
        <p>{OVERALL}</p>
        <time>{TODAY}</time>
      </header>
      <nav className="hp-lines" aria-label="Pages, and what happened there lately">
        {PAGES.map((p) => (
          <a key={p.id} className="hp-line" href={p.href}>
            <strong>{p.label}</strong>
            <Summary page={p} />
            <span className="hp-last">
              <time>{p.recent[0]!.when}</time>
              {p.recent[0]!.what}
            </span>
            <kbd>{p.key}</kbd>
          </a>
        ))}
      </nav>
    </div>
  );
}
