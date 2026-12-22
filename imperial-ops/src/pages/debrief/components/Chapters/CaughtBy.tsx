/* Chapter three: what does the explaining, in two lists, active directives and sanctioned refits,
 * side by side when there's room. Each source is one bar on one shared scale:
 * solid for the dispatches only it explains, lighter for the ones it shares with another source,
 * hatched for the ones a directive couldn't read. Bars overlap by design, so they never add up to
 * the explained total, and the strip above says so in one line. */

import { useRef, type CSSProperties } from 'react';
import { ArrowUpRight, CalendarClock, Filter } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { num } from '../../../../lib/format';
import { useFlip } from '../../hooks/useFlip';
import { useTweenedRows } from '../../hooks/useTween';
import type { Expect } from '../../model/expect';
import type { Focus } from '../../model/narrow';
import type { Replay, SourceRow } from '../../model/replay';
import { Like, Mark } from '../Shapes';

type Frames = ReturnType<typeof useTweenedRows<SourceRow, { matches: number; only: number; unevaluable: number; breaches: number }>>;

const NoSources = () => <p className="ol-empty">No active directives or sanctioned refits cover this scope. Everything closed by hand is a gap: see Tune next.</p>;

const Columns = ({ title }: { title: string }) => (
  <div className="ol-caught-cols" aria-hidden>
    <span>{title}</span>
    <span>Matches, closed by hand</span>
    <span title="Of the matches, the ones that became breaches: what softening it would touch">Breaches</span>
  </div>
);

export function CaughtBy({ r, focus, onFocus }: { r: Replay; focus: Focus | null; onFocus: (f: Focus | null) => void }) {
  const rows = r.sources;
  const frames = useTweenedRows(rows, (s) => s.id, (s) => ({ matches: s.matches, only: s.only, unevaluable: s.unevaluable, breaches: s.breaches }));
  // One scale for both lists, so a directive's bar and a window's bar compare.
  const top = Math.max(1, ...rows.map((s) => s.matches + s.unevaluable));
  const sum = rows.reduce((n, s) => n + s.matches, 0);
  const picked = focus?.kind === 'source' ? focus.id : null;

  if (rows.length === 0) return <NoSources />;

  const list = (kind: SourceRow['kind']) => frames.filter((f) => (f.row ?? rows.find((x) => x.id === f.key))?.kind === kind);

  return (
    <div className="ol-ch">
      <header className="ol-ch-sum">
        <p>
          <b className="ol-fade">{num(r.groups.explained)}</b> dispatches explained by <b className="ol-fade">{num(rows.length)}</b> {rows.length === 1 ? 'source' : 'sources'}.
        </p>
        <ul className="ol-legend" aria-label="How to read the bars">
          <li>
            <i data-part="only" /> Only this one
          </li>
          <li>
            <i data-part="shared" /> Shared with another
          </li>
          <li>
            <i data-part="unread" /> Couldn’t read a field
          </li>
          <li className="ol-legend-note" title="A dispatch a directive and a refit both explain counts on both rows, and once in the verdict.">
            Rows overlap: {num(sum)} matches, {num(r.groups.explained)} dispatches
          </li>
        </ul>
      </header>

      <div className="ol-caught-lists">
        <SourceList title="Active directives" frames={list('directive')} top={top} picked={picked} onFocus={onFocus} />
        <SourceList title="Sanctioned refits" frames={list('refit')} top={top} picked={picked} onFocus={onFocus} />
      </div>
    </div>
  );
}

function SourceList({ title, frames, top, picked, onFocus }: { title: string; frames: Frames; top: number; picked: string | null; onFocus: (f: Focus | null) => void }) {
  const ref = useRef<HTMLUListElement>(null);
  useFlip(ref, frames.map((f) => f.key).join());
  if (frames.length === 0) return null;
  return (
    <section className="ol-caught-list" aria-label={title}>
      <Columns title={title} />
      <ul className="ol-caught" ref={ref}>
        {frames.map(({ key, values, presence, row }, i) => {
          if (!row) return null;
          const on = picked === row.id;
          const shared = Math.max(0, values.matches - values.only);
          return (
            <li key={key} data-flip={key} className="ol-fade" style={{ opacity: presence, '--i': i } as CSSProperties}>
              <button className="ol-caught-row" data-picked={on || undefined} aria-pressed={on} onClick={() => onFocus(on ? null : { kind: 'source', id: row.id })}>
                <span className="ol-caught-name">
                  {row.kind === 'directive' ? <Filter size={13} aria-label="Directive" /> : <CalendarClock size={13} aria-label="Refit" />}
                  <code>{row.id}</code>
                  <span className="mn-truncate">{row.name}</span>
                </span>
                <span className="ol-caught-bar" aria-label={`${num(row.matches)} matches, ${num(row.only)} only this one`}>
                  <span className="ol-caught-track">
                    <i data-part="only" style={{ flexGrow: values.only / top }} />
                    <i data-part="shared" style={{ flexGrow: shared / top }} />
                    <i data-part="unread" style={{ flexGrow: values.unevaluable / top }} />
                  </span>
                  <b>{num(Math.round(values.matches))}</b>
                </span>
                <span className="ol-caught-inc" data-bad={row.breaches > 0 || undefined}>
                  {num(Math.round(values.breaches))}
                </span>
              </button>
              {row.kind === 'directive' ? (
                <a className="mn-icon-btn ol-caught-link" href={`#/directives/${row.id}`} aria-label={`Open ${row.id} in Directives`} title="Open in Directives">
                  <ArrowUpRight size={14} />
                </a>
              ) : (
                <span className="ol-caught-link" aria-hidden />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Every source in scope gets a row, whatever it matched, so the two lists are already as long as they'll be. */
export function CaughtBySkeleton({ expect: { directives, refits, digits } }: { expect: Expect }) {
  if (directives + refits === 0) return <NoSources />;
  const explained = digits('explained');
  return (
    <div className="ol-ch" inert>
      <header className="ol-ch-sum">
        <p>
          <b><Like>{explained}</Like></b> dispatches explained by <b><Like>{directives + refits > 9 ? '00' : '0'}</Like></b> {directives + refits === 1 ? 'source' : 'sources'}.
        </p>
        <ul className="ol-legend">
          {['Only this one', 'Shared with another', 'Couldn’t read a field'].map((part) => (
            <li key={part}>
              <i className="mn-skel" /> {part}
            </li>
          ))}
          <li className="ol-legend-note">
            <span>
              Rows overlap: <Like>{explained}</Like> matches, <Like>{explained}</Like> dispatches
            </span>
          </li>
        </ul>
      </header>
      <div className="ol-caught-lists">
        <SourceListSkeleton title="Active directives" rows={directives} open />
        <SourceListSkeleton title="Sanctioned refits" rows={refits} />
      </div>
    </div>
  );
}

function SourceListSkeleton({ title, rows, open }: { title: string; rows: number; /** Each row ends in a way to open it. */ open?: boolean }) {
  if (rows === 0) return null;
  return (
    <section className="ol-caught-list">
      <Columns title={title} />
      <ul className="ol-caught">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i}>
            <div className="ol-caught-row">
              <span className="ol-caught-name">
                <Mark size={13} />
                <code>
                  <Like>DIR-0000</Like>
                </code>
                <span className="mn-truncate">
                  <Word w={`${open ? spread(i, 17, 25) : spread(i, 9, 16)}em`} />
                </span>
              </span>
              <span className="ol-caught-bar">
                <span className="ol-caught-track">
                  <span className="mn-skel ol-segment-skel" />
                </span>
                <b>
                  <Like>00</Like>
                </b>
              </span>
              <span className="ol-caught-inc">
                <Like>0</Like>
              </span>
            </div>
            <span className={open ? 'mn-icon-btn ol-caught-link' : 'ol-caught-link'}>{open && <Mark size={14} />}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
