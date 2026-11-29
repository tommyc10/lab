/* The directives behind the stream, the busiest first. An active directive shows how many signals it
 * hid; a petitioned one shows how many it would, and how many of those hailed someone.
 *
 * Point at a directive and its signals light up on the chart. Press it and the feed narrows to them. */

import { ArrowUpRight } from 'lucide-react';
import { num } from '../../../../lib/format';
import type { DirectiveAtWork } from '../../model/types';
import './DirectivesAtWork.css';

export function DirectivesAtWork({
  rows,
  selectedId,
  onFocus,
  onSelect,
  onOpenDirective,
}: {
  rows: DirectiveAtWork[];
  /** The directive the feed is narrowed to. */
  selectedId: string | null;
  /** Light this directive's signals on the chart (null to stop). */
  onFocus: (directiveId: string | null) => void;
  onSelect: (directiveId: string) => void;
  onOpenDirective: (directiveId: string) => void;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <section className="al-directives" data-tour="al-directives">
      <h2>
        Directives at work <span className="mn-subtle">signals that fit each directive</span>
      </h2>
      {rows.length ? (
        <ul onPointerLeave={() => onFocus(null)}>
          {rows.map(({ directive, count, hailed }) => {
            const active = directive.status === 'active';
            return (
              <li key={directive.id} data-selected={directive.id === selectedId || undefined} data-status={directive.status}>
                <button
                  className="al-directive"
                  aria-pressed={directive.id === selectedId}
                  onClick={() => onSelect(directive.id)}
                  onPointerEnter={() => onFocus(directive.id)}
                  onFocus={() => onFocus(directive.id)}
                  onBlur={() => onFocus(null)}
                >
                  <span className="mn-dot" data-status={directive.status} />
                  <span className="al-directive-name mn-truncate">{directive.name}</span>
                  <span className="al-directive-count">
                    {active ? (
                      <>
                        <b>{num(count)}</b> hidden
                      </>
                    ) : (
                      <>
                        <b>{num(count)}</b> would hide
                        {hailed > 0 && (
                          <span className="mn-bad">
                            {' '}
                            · {num(hailed)} {hailed === 1 ? 'hail' : 'hails'}
                          </span>
                        )}
                      </>
                    )}
                  </span>
                  {/* One thin bar per directive, on a shared scale. A petitioned directive's is hollow, and the
                      part that hailed someone is red. */}
                  <span className="al-directive-bar" aria-hidden>
                    <span style={{ width: `${((count - (active ? 0 : hailed)) / max) * 100}%` }} />
                    {!active && hailed > 0 && <span data-hailed style={{ width: `${(hailed / max) * 100}%` }} />}
                  </span>
                </button>
                <button className="mn-icon-btn" onClick={() => onOpenDirective(directive.id)} aria-label={`Open ${directive.id}`} title="Open the directive">
                  <ArrowUpRight size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="al-note">No signal in this stretch fits a directive.</p>
      )}
    </section>
  );
}
