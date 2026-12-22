/* Index: a quiet greeting, then every page as one line across the whole screen: its name, how
 * it is, and the last thing that happened there. */

import { PAGES, PAGE_KEYS } from '../data';
import { Hello } from '../Hello';
import { Summary } from '../Summary';
import { useKeys } from '../useKeys';

export function Index() {
  useKeys(PAGE_KEYS);
  return (
    <div className="hp-page" data-arrive>
      <Hello />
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
