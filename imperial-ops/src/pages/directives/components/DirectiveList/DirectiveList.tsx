/* The directive list: title, crew filter, search, status tabs, sort, the rows, and keyboard hints.
 * It shows whatever `visible` it's given; filtering and sorting happen in useDirectiveView.
 * `pinned` is whatever the page wants above the rows (the overnight suggestions), or in their
 * place on the Unseen tab, which lists suggestions rather than directives.
 *
 * While the directives are on their way, the counts and the rows are shapes; everything else is
 * already itself, and what's typed or picked meanwhile is kept for when they land. */

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { AlertTriangle, Clock, Flag, Search } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { NOW } from '../../../../lib/clock';
import { pct } from '../../../../lib/format';
import type { Pin } from '../../hooks/usePinnedCrews';
import { STATUS_TABS, crewName, type StatusFilter, type ViewState } from '../../model/browse';
import { dotStatus, statusLabel } from '../../model/labels';
import { isLowConfidence } from '../../model/policy';
import type { Directive } from '../../model/types';
import { countdown } from '../../model/window';
import { CrewPicker } from '../CrewPicker/CrewPicker';
import { SortMenu } from './SortMenu';
import './DirectiveList.css';

/** How many rows to draw while they're on their way. */
const ROWS = 20;

/** A row to come: a real row's boxes, with shapes for its words. */
const RowShape = ({ i }: { i: number }) => (
  <div className="mn-row" aria-hidden inert>
    <span className="mn-skel" data-shape="pill" style={{ width: 8, height: 8 }} />
    <div className="mn-row-main">
      <div className="mn-row-name">
        <Word w={spread(i, 230, 320)} />
      </div>
      <div className="mn-row-meta">
        <span className="mn-mono">
          <Word w={58} />
        </span>
        <span className="mn-truncate">
          <Word w={spread(i + 5, 50, 110)} />
        </span>
      </div>
    </div>
    <div className="mn-row-side">
      <span className="mn-row-conf">
        <span>
          <Word w={26} />
        </span>
      </span>
      <span className="mn-subtle">
        <Word w={34} />
      </span>
    </div>
  </div>
);

export function DirectiveList({
  hidden,
  loading,
  directives,
  view,
  update,
  pins,
  onTogglePin,
  visible,
  counts,
  selectedId,
  onSelect,
  searchRef,
  pinned,
  arrivedId,
  leaving,
}: {
  hidden: boolean;
  /** The directives are on their way. */
  loading: boolean;
  /** Every directive, for the crew filter's counts. `visible` is what the list shows. */
  directives: Directive[];
  view: ViewState;
  update: (patch: Partial<ViewState>) => void;
  pins: Pin[];
  onTogglePin: (pin: Pin) => void;
  visible: Directive[];
  counts: Record<StatusFilter, number>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  pinned?: ReactNode;
  /** A directive that has just joined the list, petitioned from a suggestion with the pointer. */
  arrivedId?: string | null;
  /** A directive just decided on with the pointer, still on screen for its exit, and its old place. */
  leaving?: { directive: Directive; at: number } | null;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  // (Back in the list before its exit ends, it's an ordinary row again, so it isn't drawn twice.)
  const exiting = leaving && !visible.some((r) => r.id === leaving.directive.id) ? leaving : null;
  const drawn = exiting ? [...visible.slice(0, exiting.at), exiting.directive, ...visible.slice(exiting.at)] : visible;

  // Keep the selected row in view when J/K moves past the edge of the list, and when a linked one lands.
  useEffect(() => {
    listRef.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId, loading]);

  return (
    <section className="mn-list" inert={hidden}>
      <header className="mn-list-head" data-tour="list-tools">
        <div className="mn-list-title">
          <h1>Directives</h1>
          <CrewPicker loading={loading} directives={directives} view={view} update={update} pins={pins} onTogglePin={onTogglePin} />
        </div>
        <div className="mn-list-find">
          <label className="mn-search">
            <Search size={14} />
            <input
              ref={searchRef}
              value={view.query}
              onChange={(e) => update({ query: e.target.value })}
              placeholder="Search directives, devices, sources"
            />
            <kbd>/</kbd>
          </label>
          <SortMenu sort={view.sort} dir={view.dir} onChange={update} />
        </div>
        <div className="mn-list-tools">
          <div className="mn-tabs" role="tablist">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={view.status === tab.key}
                className="mn-tab"
                data-active={view.status === tab.key || undefined}
                onClick={() => update({ status: tab.key })}
              >
                {tab.label}
                {/* As wide as the digits to come: two for All. */}
                <span>{loading ? <Word w={tab.key === 'all' ? 14.4 : 7.2} /> : counts[tab.key]}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mn-rows" ref={listRef} data-tour="rows" role="listbox" aria-label="Directives" aria-busy={loading}>
        {pinned}
        {loading && Array.from({ length: ROWS }, (_, i) => <RowShape key={i} i={i} />)}
        {drawn.map((directive) => (
          <div
            key={directive.id}
            role="option"
            aria-selected={directive.id === selectedId}
            className="mn-row"
            data-selected={directive.id === selectedId || undefined}
            data-arrived={directive.id === arrivedId || undefined}
            data-leaving={directive === exiting?.directive || undefined}
            onClick={() => onSelect(directive.id)}
          >
            <span className="mn-dot" data-status={dotStatus(directive)} aria-label={statusLabel(directive)} />
            <div className="mn-row-main">
              <div className="mn-row-name">{directive.name}</div>
              <div className="mn-row-meta">
                <span className="mn-mono">{directive.id}</span>
                {directive.window && (
                  <span className="mn-row-mark">
                    <Clock size={12} aria-hidden />
                    {countdown(directive, NOW)}
                  </span>
                )}
                {directive.flag && (
                  <span className="mn-row-mark" title="Marked not chatter">
                    <Flag size={12} aria-label="Marked not chatter" />
                  </span>
                )}
                <span className="mn-truncate">{crewName(directive, view.groupBy)}</span>
              </div>
            </div>
            <div className="mn-row-side">
              <span className="mn-row-conf" data-low={isLowConfidence(directive) || undefined}>
                {isLowConfidence(directive) && <AlertTriangle size={12} aria-label="Low confidence" />}
                {pct(directive.confidence)}
              </span>
              <span className="mn-subtle">{directive.breachCount} inc</span>
            </div>
          </div>
        ))}
        {!loading && drawn.length === 0 && !pinned && (
          <div className="mn-empty">
            <div>No directives match</div>
            <button className="mn-btn" onClick={() => update({ query: '', status: 'all', crewId: 'all' })}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      <footer className="mn-hints">
        <span><kbd>J</kbd><kbd>K</kbd> Navigate</span>
        <span><kbd>/</kbd> Search</span>
        <span><kbd>⌘K</kbd> Commands</span>
      </footer>
    </section>
  );
}
