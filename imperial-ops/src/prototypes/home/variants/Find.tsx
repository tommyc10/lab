/* Find: the page is a question. Type a system, a rule or a piece of work, and each result
 * already says how it is, so most of the time there's nothing to open. */

import { useState } from 'react';
import { Search } from 'lucide-react';
import { PICK_UP, THINGS, find } from '../data';

export function Find() {
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  const asked = query.trim() !== '';
  const rows = asked ? find(query) : PICK_UP.map((name) => THINGS.find((t) => t.name === name)!);

  return (
    <div className="hp-scroll">
      <div className="hp-find hp-arrive" data-arrive>
        <h1 className="hp-title">What do you want to check?</h1>
        <label className="hp-ask">
          <Search size={16} aria-hidden />
          <input
            autoFocus
            value={query}
            placeholder="A system, a rule, some planned work"
            aria-label="What do you want to check?"
            role="combobox"
            aria-expanded
            aria-controls="hp-results"
            aria-activedescendant={rows[at] ? `hp-r${at}` : undefined}
            onChange={(e) => {
              setQuery(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setAt((i) => Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))));
              } else if (e.key === 'Enter' && rows[at]) location.hash = rows[at].href;
              else if (e.key === 'Escape') setQuery('');
            }}
          />
        </label>
        <p className="hp-meta hp-find-label">{asked ? (rows.length ? 'Now' : '') : 'Likely today'}</p>
        <ul id="hp-results" role="listbox" aria-label="Results">
          {rows.map((t, i) => (
            <li key={t.kind + t.name} id={`hp-r${i}`} role="option" aria-selected={i === at}>
              <a className="hp-result" href={t.href} tabIndex={-1} data-at={i === at || undefined} onPointerMove={() => setAt(i)}>
                <span className="hp-result-name">{t.name}</span>
                <span className="hp-result-kind">{t.kind}</span>
                <span className="hp-result-answer">{t.answer}</span>
              </a>
            </li>
          ))}
        </ul>
        {asked && rows.length === 0 && <p className="hp-lead">Nothing by that name. Try a system, such as “cooling” or “network”.</p>}
      </div>
    </div>
  );
}
