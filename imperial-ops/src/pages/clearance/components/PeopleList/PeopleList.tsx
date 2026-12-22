/* The list column: everyone who's been let in, and whoever's been summoned and hasn't signed
 * in yet. Search finds people by name or email, and also by what they can see: "reactor"
 * lists everyone who can see Reactor Core, which is the question a commander is usually asking.
 *
 * It's the same frame as every other page's list column: title, search, tabs, rows, keys. While the
 * people are on their way, the counts and the rows are shapes; the rest is already itself. */

import type { RefObject } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { initials, type Match } from '../../model/people';
import { coveredCrews } from '../../model/scopes';
import type { Person } from '../../model/types';
import './PeopleList.css';

export type Show = 'everyone' | 'summoned' | 'commanders';

/** How many rows to draw while they're on their way. */
const ROWS = 15;

/** A row to come: a real row's boxes, with shapes for its words. */
const RowShape = ({ i }: { i: number }) => (
  <div className="ac-row" aria-hidden inert>
    <span className="mn-skel" data-shape="pill" style={{ width: 28, height: 28 }} />
    <span className="ac-row-text">
      <span className="ac-row-name">
        <b className="mn-truncate">
          <Word w={spread(i, 80, 130)} />
        </b>
      </span>
      <span className="ac-row-meta mn-truncate">
        <Word w={spread(i + 5, 110, 150)} />
      </span>
    </span>
    <span className="ac-row-count">
      <Word w={8} />
    </span>
  </div>
);

export function PeopleList({
  hidden,
  loading,
  matches,
  counts,
  show,
  onShow,
  selectedId,
  summoning,
  edited,
  arrived,
  onPick,
  onSummon,
  query,
  onQuery,
  searchRef,
}: {
  hidden: boolean;
  /** The people are on their way. */
  loading: boolean;
  /** Who the search and the tab let through, in order. */
  matches: Match[];
  /** How many each tab would show, under the search. */
  counts: Record<Show, number>;
  show: Show;
  onShow: (show: Show) => void;
  selectedId: string | null;
  /** The summons is open in the pane. */
  summoning: boolean;
  /** People with changes not saved yet. */
  edited: Set<string>;
  /** People just summoned, who rise into the list. */
  arrived: Set<string>;
  onPick: (person: Person) => void;
  onSummon: (via: 'key' | 'pointer') => void;
  query: string;
  onQuery: (query: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <aside className="mn-list" inert={hidden}>
      <header className="ac-list-head">
        <div className="ac-list-title">
          <h1>Clearance</h1>
          <button className="mn-btn ac-summon" onClick={(e) => onSummon(e.detail > 0 ? 'pointer' : 'key')} data-active={summoning || undefined}>
            <UserPlus size={15} />
            Summon
            <kbd>N</kbd>
          </button>
        </div>
        <label className="mn-search">
          <Search size={14} />
          <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search people, emails or crews" />
          <kbd>/</kbd>
        </label>
        <div className="mn-tabs" role="tablist" aria-label="Show">
          {(
            [
              ['everyone', 'Everyone'],
              ['summoned', 'Summoned'],
              ['commanders', 'Commanders'],
            ] as const
          ).map(([key, label]) => (
            <button key={key} role="tab" aria-selected={show === key} className="mn-tab" data-active={show === key || undefined} onClick={() => onShow(key)}>
              {/* As wide as the digits to come: two for Everyone. */}
              {label} <span>{loading ? <Word w={key === 'everyone' ? 14.4 : 7.2} /> : counts[key]}</span>
            </button>
          ))}
        </div>
        <div className="ac-list-cols" aria-hidden>
          <span>Person</span>
          <span>Crews</span>
        </div>
      </header>

      <nav className="ac-rows" aria-label="People" aria-busy={loading}>
        {loading && Array.from({ length: ROWS }, (_, i) => <RowShape key={i} i={i} />)}
        {matches.map(({ person, via }) => (
          <button
            key={person.id}
            className="ac-row"
            aria-current={person.id === selectedId || undefined}
            data-summoned={person.status === 'summoned' || undefined}
            data-arrived={arrived.has(person.id) || undefined}
            onClick={() => onPick(person)}
          >
            <span className="mn-avatar ac-row-avatar" aria-hidden>
              {initials(person.name)}
            </span>
            <span className="ac-row-text">
              <span className="ac-row-name">
                <b className="mn-truncate">{person.name}</b>
                {person.role === 'commander' && <span className="ac-chip-quiet">Commander</span>}
                {person.status === 'summoned' && (
                  <span className="ac-chip-quiet" data-status="summoned">
                    <span className="mn-dot" data-status="petitioned" />
                    Summoned
                  </span>
                )}
              </span>
              <span className="ac-row-meta mn-truncate">{via ? <>Sees {via}</> : person.email}</span>
            </span>
            {edited.has(person.id) ? (
              <span className="ac-row-edited" title="Changes not saved yet">
                Unsaved
              </span>
            ) : (
              <span className="ac-row-count" title="Crews they can see">
                {coveredCrews(person.grants).size}
              </span>
            )}
          </button>
        ))}
        {!loading && !matches.length && (
          <div className="mn-empty ac-rows-empty">
            {query.trim() ? `Nobody matches “${query.trim()}”, by name, email or what they can see.` : show === 'summoned' ? 'No summonses waiting. Everyone summoned has signed in.' : 'Nobody here yet.'}
          </div>
        )}
      </nav>

      <footer className="ac-list-foot">
        <span>
          <kbd>J</kbd> <kbd>K</kbd> Navigate
        </span>
        <span>
          <kbd>N</kbd> Summon
        </span>
        <span>
          <kbd>⌘K</kbd> Commands
        </span>
      </footer>
    </aside>
  );
}
