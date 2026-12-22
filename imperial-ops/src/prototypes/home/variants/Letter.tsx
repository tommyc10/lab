/* Letter: the welcome is the page. A few large sentences say how things are, and each page's name
 * in them is the way there. Beside it, the latest from everywhere, newest first. */

import { GREETING, PAGES, PAGE_KEYS, TODAY, page } from '../data';
import { useKeys } from '../useKeys';

const To = ({ id, children }: { id: string; children: string }) => <a href={page(id).href}>{children}</a>;

const LATEST = [
  ['alerts', 0],
  ['maintenance', 0],
  ['maintenance', 1],
  ['rules', 0],
  ['forecast', 0],
  ['incidents', 0],
  ['rules', 1],
] as const;

export function Letter() {
  useKeys(PAGE_KEYS);
  return (
    <div className="hp-page hp-letter" data-arrive>
      <article>
        <time>{TODAY}</time>
        <h1>{GREETING}</h1>
        <p>
          It’s been quiet since Friday. There are no open <To id="incidents">incidents</To>, and <To id="alerts">alerts</To> are where they usually are for a Monday. Three{' '}
          <To id="maintenance">maintenance</To> jobs are running, one of them late.
        </p>
        <p>
          Three new <To id="rules">rules</To> have been suggested. The <To id="forecast">forecast</To> has Thursday evening as the busy one this week.
        </p>
      </article>
      <section className="hp-latest" aria-label="Lately">
        <h2>Lately</h2>
        <ol>
          {LATEST.map(([id, i]) => (
            <li key={id + i}>
              <a href={page(id).href}>
                <time>{page(id).recent[i]!.when}</time>
                <span>{page(id).recent[i]!.what}</span>
                <small>{page(id).label}</small>
              </a>
            </li>
          ))}
        </ol>
      </section>
      <nav className="hp-short" aria-label="Pages">
        {PAGES.map((p) => (
          <a key={p.id} href={p.href}>
            {p.label} <kbd>{p.key}</kbd>
          </a>
        ))}
      </nav>
    </div>
  );
}
