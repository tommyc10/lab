/* The list column: the refits sorted into categories (each crew, or each family of device
 * where nobody set a crew), with how many are in place and late in each. The ones with
 * something late lead. Pick one and the detail pane draws its refits (see CrewTimeline).
 *
 * It's the same frame as every other page's list column: title, search, rows, keys. While the
 * refits are on their way, what a category is and the rows are shapes (RowShape). */

import type { RefObject } from 'react';
import { Search } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { EVERY, type Crew } from '../../model/categories';
import './CrewList.css';

/** How many categories to draw while they're on their way: "Every refit", and
 *  about as many crews as usually have some. */
const SHAPES = 10;

/** A category to come, in a real row's layout. The first is "Every refit", which has no second line
 *  and no meter. The meter's shape is its whole track: how full it is, only the refits know. */
function RowShape({ i }: { i: number }) {
  const every = i === 0;
  return (
    <div className="cw-crew" data-every={every || undefined} aria-hidden>
      <span className="cw-crew-name mn-truncate">
        <b>
          <Word w={every ? 67 : spread(i, 72, 150)} />
        </b>
        {!every && (
          <small>
            <Word w={spread(i + 4, 52, 108)} />
          </small>
        )}
      </span>
      <span className="cw-crew-count">
        <Word w={8} />
      </span>
      {!every && (
        <span className="cw-crew-meter">
          <span className="mn-skel" />
        </span>
      )}
    </div>
  );
}

/** The list column: every category, what's in place and late in each. */
export function CrewList({
  hidden,
  loading,
  crews,
  crew,
  onPick,
  noun,
  query,
  onQuery,
  searchRef,
}: {
  hidden: boolean;
  /** The refits haven't landed yet. */
  loading: boolean;
  crews: Crew[];
  crew?: Crew;
  onPick: (key: string) => void;
  /** What a category is here: "crew", "device family". */
  noun: string;
  query: string;
  onQuery: (query: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const busiest = Math.max(1, ...crews.filter((g) => g.category !== EVERY).map((g) => g.inPlace));
  return (
    <aside className="mn-list" inert={hidden} data-tour="cw-list">
      <header className="cw-list-head">
        <div className="cw-list-title">
          <h1>Refits</h1>
        </div>
        <label className="mn-search">
          <Search size={14} />
          <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search refits, dispatches, crews" />
          <kbd>/</kbd>
        </label>
        <div className="cw-crews-cols">
          <span>By {loading ? <Word w={27} /> : noun}</span>
          <span>In place</span>
        </div>
      </header>

      <nav className="cw-rows cw-crews-list" aria-label={loading ? 'Categories' : `Each ${noun}`} aria-busy={loading}>
        {loading && Array.from({ length: SHAPES }, (_, i) => <RowShape key={i} i={i} />)}
        {crews.map((g) => (
          <button
            key={g.category.key}
            className="cw-crew"
            aria-current={g === crew || undefined}
            data-every={g.category === EVERY || undefined}
            onClick={() => onPick(g.category.key)}
          >
            <span className="cw-crew-name mn-truncate">
              <b data-mono={g.category.mono || undefined}>{g.category.label}</b>
              {g.category.sub && <small>{g.category.sub}</small>}
            </span>
            {g.late > 0 && <em>{g.late} late</em>}
            <span className="cw-crew-count">{g.inPlace}</span>
            {/* How busy it is beside the busiest, and how much of that is late. */}
            {g.category !== EVERY && (
              <span className="cw-crew-meter" aria-hidden>
                <i
                  style={{
                    width: `${((g.inPlace - g.late) / busiest) * 100}%`,
                  }}
                />
                {g.late > 0 && <i data-late style={{ width: `${(g.late / busiest) * 100}%` }} />}
              </span>
            )}
          </button>
        ))}
        {!loading && !crews.length && <div className="mn-empty">No refits match</div>}
      </nav>

      <footer className="cw-list-foot">
        <span>
          <kbd>J</kbd> <kbd>K</kbd> Navigate
        </span>
        <span>
          <kbd>M</kbd> Plan
        </span>
        <span>
          <kbd>⌘K</kbd> Commands
        </span>
      </footer>
    </aside>
  );
}
