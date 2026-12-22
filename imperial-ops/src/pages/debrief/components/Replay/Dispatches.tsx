/* The dispatch dock: every dispatch in the scope, always beside the chapters, never at the bottom
 * of a long page. It starts on the dispatches closed by hand, grouped by verdict, with each group
 * folded to one line, so the list is an overview first and a list second. Anything picked in a
 * chapter narrows it at once, and the chips along its top say what's narrowing it and let go.
 *
 * Narrow, a dispatch is two lines. Widened (T), the dock takes the whole desk and each dispatch is
 * one row of columns. J and K walk the dispatches that are showing; Enter opens one's replay. More
 * load as the list scrolls near its end. */

import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { ChevronRight, Maximize2, Minimize2, Search, X } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { num } from '../../../../lib/format';
import { systemName } from '../../data/mockData';
import { GROUP_BYS, VERDICT_ORDER, isOpen, lifeOf, type GroupBy, type DispatchGroup } from '../../model/chapters';
import { possible, type Expect } from '../../model/expect';
import { CAUSE_LABEL, WEEK, dayMonth } from '../../model/labels';
import type { Replayed } from '../../model/replay';
import { LIFECYCLE, LIFE_KEYS, VERDICT, VERDICT_SHORT, VERDICT_TONE, type LifeKey } from '../../model/words';
import { Like, LikePill, Lines } from '../Shapes';
import './dock.css';

export const lifeKey = lifeOf;

const when = (ms: number) =>
  new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) +
  ' ' +
  new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

export const PAGE = 80;

export interface Chip {
  key: string;
  label: ReactNode;
  onClear: () => void;
}

export function Dispatches({
  rows,
  groups,
  total,
  groupBy,
  onGroupBy,
  chosen,
  onToggleGroup,
  chips,
  handOnly,
  onHandOnly,
  query,
  onQuery,
  searchRef,
  selected,
  onSelect,
  onOpen,
  limit,
  onMore,
  stale,
  wide,
  onWide,
  showSystem,
  ready,
  expect,
}: {
  rows: Replayed[];
  groups: DispatchGroup[];
  /** Every dispatch in the scope, before any narrowing. */
  total: number;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  chosen: Record<string, boolean>;
  onToggleGroup: (key: string, open: boolean) => void;
  /** What's narrowing the list, each with a way to let go. */
  chips: Chip[];
  handOnly: boolean;
  onHandOnly: () => void;
  query: string;
  onQuery: (q: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  selected: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string, how: 'pointer' | 'key') => void;
  limit: number;
  onMore: () => void;
  stale: boolean;
  wide: boolean;
  onWide: (e: MouseEvent) => void;
  showSystem: boolean;
  ready: boolean;
  expect: Expect;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected) return;
    scrollRef.current?.querySelector(`[data-id="${selected}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  // Load the next page as the end of what's drawn comes near.
  const more = useRef(onMore);
  more.current = onMore;
  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && more.current(), { root: scrollRef.current, rootMargin: '400px 0px' });
    io.observe(end);
    return () => io.disconnect();
  }, [ready]);

  // Draw the open groups' dispatches up to the limit, across groups, in order.
  let budget = limit;
  let hidden = 0;
  const drawn = groups.map((g) => {
    const open = isOpen(g, groups, rows.length, chosen);
    if (!open) return { g, open, list: [] as Replayed[] };
    const list = g.rows.slice(0, Math.max(0, budget));
    budget -= list.length;
    hidden += g.rows.length - list.length;
    return { g, open, list };
  });
  const flat = groupBy === 'flat';
  const folded = !flat && drawn.every((d) => !d.open);
  const biggest = Math.max(1, ...groups.map((g) => g.rows.length));

  return (
    <aside className="ol-dock" data-wide={wide || undefined} aria-label="Dispatches">
      <header className="ol-dock-head">
        <div className="ol-dock-title">
          <h2>Dispatches</h2>
          <span className="ol-dock-count">
            {ready ? (
              <>
                <b>{num(rows.length)}</b> of {num(total)}
              </>
            ) : (
              <>
                <b><Like>{expect.digits(handOnly ? 'closedByHand' : 'total')}</Like></b> of <Like>{expect.digits('total')}</Like>
              </>
            )}
          </span>
          <button className="mn-icon-btn ol-dock-wide" onClick={onWide} aria-pressed={wide} aria-label={wide ? 'Dock the dispatches' : 'Widen the dispatches'} title={wide ? 'Dock  T' : 'Widen  T'}>
            {wide ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>

        <div className="ol-dock-tools">
          <label className="mn-search ol-dock-search">
            <Search size={14} />
            <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="ID, device or title" aria-label="Search dispatches" />
            {query ? (
              <button className="ol-clear" onClick={() => onQuery('')} aria-label="Clear search">
                <X size={12} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          <button className="ol-dock-hand" aria-pressed={handOnly} onClick={onHandOnly} title="Only dispatches closed by hand get a verdict">
            <i aria-hidden />
            By hand
          </button>
        </div>

        <div className="ol-dock-by" role="radiogroup" aria-label="Group the dispatches by">
          <span className="ol-dock-by-label">Group</span>
          {GROUP_BYS.map((b) => (
            <button key={b.id} role="radio" aria-checked={groupBy === b.id} data-active={groupBy === b.id || undefined} onClick={() => onGroupBy(b.id)}>
              {b.name}
            </button>
          ))}
          <kbd className="ol-dock-by-key" title="Next grouping">
            B
          </kbd>
        </div>

        {chips.length > 0 && (
          <ul className="ol-dock-chips" aria-label="Narrowed by">
            {chips.map((c) => (
              <li key={c.key}>
                <span className="mn-truncate">{c.label}</span>
                <button onClick={c.onClear} aria-label="Let go">
                  <X size={11} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </header>

      <div className="ol-dock-scroll" ref={scrollRef} data-sheen-stale={(ready && stale) || undefined} aria-busy={!ready || stale}>
        {!ready ? (
          <DockSkeleton expect={expect} groupBy={groupBy} handOnly={handOnly} wide={wide} showSystem={showSystem} />
        ) : rows.length === 0 ? (
          <p className="ol-empty">No dispatches match. Let go of a chip above, or clear the search.</p>
        ) : (
          <>
            {wide && !folded && (
              <Columns showSystem={showSystem} />
            )}
            {drawn.map(({ g, open, list }) => (
              <section key={g.key} className="ol-dock-group" data-open={open || undefined}>
                {!flat && (
                  <button className="ol-dock-ghead" aria-expanded={open} onClick={() => onToggleGroup(g.key, !open)}>
                    <ChevronRight size={13} className="ol-dock-chev" aria-hidden />
                    {g.tone && <i className="ol-swatch" data-tone={g.tone} />}
                    <span className="ol-dock-glabel">
                      <span className="mn-truncate">{g.label}</span>
                      {g.sub && <small className="mn-truncate">{g.sub}</small>}
                    </span>
                    <span className="ol-dock-gbar" aria-hidden>
                      <i style={{ transform: `scaleX(${g.rows.length / biggest})` }} />
                    </span>
                    {g.breaches > 0 && (
                      <span className="ol-dock-ginc" title={`${num(g.breaches)} became breaches`}>
                        {num(g.breaches)}
                      </span>
                    )}
                    <b>{num(g.rows.length)}</b>
                  </button>
                )}
                {open && list.length > 0 && (
                  <ul className="ol-dock-list">
                    {list.map((r, i) => (
                      <Row key={r.dispatch.id} r={r} i={i} selected={selected === r.dispatch.id} onSelect={onSelect} onOpen={onOpen} showSystem={showSystem} />
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {folded && (
              <p className="ol-dock-hint">
                Open a group, or pick anything in a chapter and the dispatches it counted land here. A <span className="ol-dock-hint-dot" aria-hidden /> marks how many became breaches.
              </p>
            )}
            <div ref={endRef} className="ol-dock-end">
              {hidden > 0 && (
                <button className="mn-btn ol-more" onClick={onMore}>
                  {num(hidden)} more
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

const Columns = ({ showSystem }: { showSystem: boolean }) => (
  <div className="ol-dock-cols" aria-hidden>
    <span>Dispatch</span>
    <span>Opened</span>
    <span>{showSystem ? 'System and device' : 'Device'}</span>
    <span>Cause</span>
    <span>What happened</span>
    <span>Today’s logic</span>
  </div>
);

function Row({ r, i, selected, onSelect, onOpen, showSystem }: { r: Replayed; i: number; selected: boolean; onSelect: (id: string) => void; onOpen: (id: string, how: 'pointer' | 'key') => void; showSystem: boolean }) {
  const t = r.dispatch;
  const k: LifeKey = lifeOf(r);
  const hand = k === 'closedByHand';
  return (
    <li>
      <button
        className="ol-trow"
        data-id={t.id}
        data-selected={selected || undefined}
        data-hand={hand || undefined}
        style={{ '--i': Math.min(i, 10) } as CSSProperties}
        onFocus={() => onSelect(t.id)}
        onClick={(e) => {
          onSelect(t.id);
          onOpen(t.id, e.detail === 0 ? 'key' : 'pointer');
        }}
      >
        <i className="ol-swatch ol-trow-tone" data-tone={VERDICT_TONE[r.verdict]} title={VERDICT_SHORT[r.verdict]} />
        <span className="ol-trow-id">
          <code>{t.id}</code>
          <span className="ol-trow-title">{t.title}</span>
        </span>
        <span className="ol-trow-when">{when(t.at)}</span>
        <span className="ol-trow-device">
          {showSystem && <span className="ol-trow-svc">{systemName(t.systemId)}</span>}
          <code>{t.device}</code>
        </span>
        <span className="ol-trow-cause">{CAUSE_LABEL[t.cause]}</span>
        <span className="ol-trow-life">
          {t.outcome === 'breach' && <span className="ol-trow-inc">Breach</span>}
          <span className="ol-life" data-life={k}>
            {LIFECYCLE[k]}
          </span>
        </span>
        <span className="ol-trow-verdict">{VERDICT_SHORT[r.verdict]}</span>
      </button>
    </li>
  );
}

/** The groups a run like this will come back in, by the width of their words and counts. A device's
 *  or a week's has a second line. */
function likeGroups(expect: Expect, by: GroupBy, handOnly: boolean): { label: string; sub?: string; count: string }[] {
  if (by === 'verdict') return VERDICT_ORDER.filter((v) => possible(expect, v)).map((v) => ({ label: VERDICT[v], count: expect.digits(v) }));
  if (by === 'life') return (handOnly ? LIFE_KEYS.slice(0, 1) : LIFE_KEYS).map((k) => ({ label: LIFECYCLE[k], count: expect.digits(k) }));
  if (by === 'week')
    return Array.from({ length: expect.weeks }, (_, i) => {
      const start = expect.scope.to - (i + 1) * WEEK;
      return { label: `Week of ${dayMonth(start)}`, sub: `to ${dayMonth(start + WEEK - 1)}`, count: '00' };
    });
  return Array.from({ length: expect.scope.systemId === 'all' ? 28 : 4 }, (_, i) => ({ label: 'x'.repeat(Math.round(spread(i, 11, 17))), sub: 'x'.repeat(Math.round(spread(i + 5, 10, 20))), count: '00' }));
}

/** Enough rows to fill the tallest dock. */
const ROWS = 40;

/** The dock before its dispatches: its groups folded to a line each, or, when it's one list, the
 *  rows, in the row's own two lines (one, widened). */
function DockSkeleton({ expect, groupBy, handOnly, wide, showSystem }: { expect: Expect; groupBy: GroupBy; handOnly: boolean; wide: boolean; showSystem: boolean }) {
  const flat = groupBy === 'flat';
  const heads = flat ? [] : likeGroups(expect, groupBy, handOnly);
  const open = flat || heads.length === 1;
  return (
    <div inert>
      {wide && open && <Columns showSystem={showSystem} />}
      {heads.map(({ label, sub, count }, i) => (
        <section key={i} className="ol-dock-group" data-open={open || undefined}>
          <div className="ol-dock-ghead">
            <ChevronRight size={13} className="ol-dock-chev" />
            {!sub && <i className="mn-skel ol-swatch" />}
            <span className="ol-dock-glabel">
              <span className="mn-truncate">
                <Like>{label}</Like>
              </span>
              {sub && (
                <small className="mn-truncate">
                  <Like>{sub}</Like>
                </small>
              )}
            </span>
            <span className="mn-skel ol-dock-gbar" />
            <span className="ol-dock-ginc" data-waiting>
              <span>
                <Like>• 00</Like>
              </span>
            </span>
            <b>
              <Like>{count}</Like>
            </b>
          </div>
        </section>
      ))}
      {open ? (
        <ul className="ol-dock-list">
          {Array.from({ length: ROWS }, (_, i) => (
            <li key={i}>
              <div className="ol-trow" data-hand>
                <i className="mn-skel ol-trow-tone" />
                <span className="ol-trow-id">
                  <code>
                    <Like>DSP-00000</Like>
                  </code>
                  <span className="ol-trow-title">
                    <Word w={`${spread(i, 15, 26)}em`} />
                  </span>
                </span>
                <span className="ol-trow-when">
                  <Like>00 Sept 00:00</Like>
                </span>
                <span className="ol-trow-device">
                  {showSystem && (
                    <span className="ol-trow-svc">
                      <Word w={`${spread(i + 7, 5, 9)}em`} />
                    </span>
                  )}
                  <code>
                    <Word w={`${Math.round(spread(i, 11, 15))}ch`} />
                  </code>
                </span>
                <span className="ol-trow-cause">
                  <Word w={`${spread(i + 2, 4.5, 7)}em`} />
                </span>
                <span className="ol-trow-life">
                  <LikePill className="ol-life">{LIFECYCLE.closedByHand}</LikePill>
                </span>
                <span className="ol-trow-verdict">
                  <Like>{VERDICT_SHORT.none}</Like>
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ol-dock-hint">
          <Lines chars={118} />
        </p>
      )}
    </div>
  );
}
