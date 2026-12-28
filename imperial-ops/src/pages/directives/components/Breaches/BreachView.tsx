/* One breach, opened from any breach row. It's a popup over the page, so the directive stays
 * where it was underneath, and it answers the reviewer's question: was this chatter, or a
 * real breach the directive would have hidden?
 *
 *   journey   the breach as the line it travelled, from the first signal to the moment it
 *             closed, with the time between each step. The verdict is where the line ends.
 *   columns   under the line: why the directive matched, how it ended, the device's other breaches
 *
 * Nothing is in a card: the line carries the story and hairlines divide the rest.
 *
 * The popup is the browser's own <dialog>, opened with showModal(). That gives us, for free:
 * focus kept inside it, Esc to close, the page behind made unclickable, and a ::backdrop
 * to dim it. The action buttons stay in the header, so the decision is one click away. */

import { useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { AlertTriangle, BellOff, ChevronLeft, ChevronRight, Wrench, X, type LucideIcon } from 'lucide-react';
import { clockTime, duration, shortDate } from '../../../../lib/format';
import { allBreaches, crewById, breachDetail } from '../../data/mockData';
import { RESOLUTION_LABEL } from '../../model/labels';
import type { RelatedBreach, Directive, DirectiveAction } from '../../model/types';
import { ActionButtons } from '../common/ActionButtons';
import './BreachesPanel.css'; // the header row is shared with the breach list
import './BreachView.css';

/** How many other breaches on the same device to list. */
const ALSO_SHOWN = 4;

/** How long the popup takes to fade out; the exit in BreachView.css is the same length. */
const EXIT_MS = 150;

export function BreachView({
  directive,
  breach,
  among,
  onOpen,
  onStep,
  onAction,
  actions,
  onClose,
}: {
  directive: Directive;
  breach: RelatedBreach;
  /** The list it was opened from, which Previous and Next walk. */
  among: RelatedBreach[];
  /** Open another breach in its place (the "also on this device" rows). */
  onOpen: (breach: RelatedBreach) => void;
  /** Move to the next (1) or previous (-1) of the directive's breaches, without closing. */
  onStep: (by: number) => void;
  onAction: (action: DirectiveAction) => void;
  /** Buttons to show in place of the directive's own (a suggestion's Petition and Dismiss). */
  actions?: ReactNode;
  onClose: () => void;
}) {
  const crew = crewById(directive.crewId);
  const detail = useMemo(() => breachDetail(directive, breach), [directive, breach]);
  const sameDevice = useMemo(
    () => allBreaches(directive).filter((i) => i.device === breach.device && i.id !== breach.id),
    [directive, breach],
  );
  const { events } = detail;
  const verdict = verdictFor(breach, directive.status === 'active' ? 'hides' : 'would hide');
  // Where it sits in that list; -1 for one opened from "also on this device".
  const position = among.findIndex((i) => i.id === breach.id);

  // Open as a modal when it appears. Closing it before it's removed hands focus back to the row.
  // Focus starts on Close, not on Sanction: a stray Enter shouldn't begin a decision.
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const leaving = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    closeButton.current?.focus();
    return () => {
      clearTimeout(leaving.current);
      el.close();
    };
  }, []);

  // Closed with the pointer: it fades out the way it came, then the page is told. Esc, and
  // Enter on Close, skip this: what the keyboard closes goes at once.
  const dismiss = () => {
    const el = dialog.current!;
    if (!el.open) return;
    el.close();
    leaving.current = window.setTimeout(onClose, EXIT_MS);
  };
  // Another breach opened in its place while it was fading out: it stays.
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (el.open) return;
    clearTimeout(leaving.current);
    el.showModal();
  }, [breach]);

  return (
    <dialog
      ref={dialog}
      className="mn-inc-modal"
      aria-label={`Breach ${breach.id}`}
      // Esc: let the page close it, so React stays in charge of what's open.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // A click on the dimmed area lands on the dialog itself, not on anything inside it.
      onClick={(e) => e.target === e.currentTarget && dismiss()}
    >
      <header className="mn-inc-head">
        <span className="mn-inc-pager">
          <button className="mn-icon-btn" onClick={() => onStep(-1)} disabled={position <= 0} aria-label="Previous breach" title="Previous (K)">
            <ChevronLeft size={15} />
          </button>
          <span>{position === -1 ? 'Same device' : `${position + 1} of ${among.length}`}</span>
          <button
            className="mn-icon-btn"
            onClick={() => onStep(1)}
            disabled={position === among.length - 1}
            aria-label="Next breach"
            title="Next (J)"
          >
            <ChevronRight size={15} />
          </button>
        </span>
        <div className="mn-inc-title">
          <div className="mn-subtle mn-truncate">
            Matched by {directive.id} · {directive.name}
          </div>
        </div>
        <a className="mn-link" href={`#/breaches/${breach.id}`}>
          Its whole journey
        </a>
        <div className="mn-inc-actions">
          {actions ?? <ActionButtons directive={directive} onAction={onAction} />}
        </div>
        <button ref={closeButton} className="mn-icon-btn" onClick={(e) => (e.detail ? dismiss() : onClose())} aria-label="Close" title="Close (Esc)">
          <X size={15} />
        </button>
      </header>

      {/* `key` starts each breach scrolled to the top and draws its line afresh, without opening the popup again. */}
      <div className="mn-inc-body" key={breach.id}>
        <header className="mn-inc-top">
          <div>
            <div className="mn-inc-meta">
              <span className="mn-mono">{breach.id}</span>
              <span>
                <span className="mn-mono">{breach.device}</span> · {crew.name}, {crew.unit} · {shortDate(breach.openedAt)}
              </span>
            </div>
            <h2 className="mn-title">{breach.title}</h2>
          </div>
          <span className="mn-badge" data-res={breach.resolution}>
            {RESOLUTION_LABEL[breach.resolution]}
          </span>
        </header>

        {/* One column per event, and a wider one for the last. Each stop draws the stretch of
            line that leads to the next, labelled with how long that stretch took. */}
        <ol
          className="mn-inc-journey"
          data-tone={verdict.tone}
          style={{ gridTemplateColumns: `repeat(${events.length - 1}, minmax(0, 1fr)) minmax(0, 1.4fr)` }}
        >
          {events.map((event, i) => {
            const last = i === events.length - 1;
            return (
              // The first event is the signal; from the second on, the breach is open.
              <li key={event.at + event.text} data-last={last || undefined} data-open={i >= 1 || undefined} style={{ '--i': i } as CSSProperties}>
                <span className="mn-inc-time">{clockTime(event.at)}</span>
                <span className="mn-inc-rail">
                  <span className="mn-inc-dot">{last && <verdict.Icon size={13} />}</span>
                  {!last && (
                    <>
                      <span className="mn-inc-line" />
                      <span className="mn-inc-gap">{between(event.at, events[i + 1].at)}</span>
                    </>
                  )}
                </span>
                {last ? (
                  <p className="mn-inc-verdict">
                    <strong>{verdict.strong}</strong> {verdict.rest}
                  </p>
                ) : (
                  <>
                    <strong>{event.actor}</strong>
                    <p>{event.text}</p>
                  </>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mn-inc-cols">
          <section>
            <h3>Why the directive matched</h3>
            {/* Each condition as the directive wrote it, then the value this breach had. */}
            <dl className="mn-inc-match">
              {detail.matched.map((c) => (
                <div key={c.field}>
                  <dt>
                    {c.field} {c.op} {c.value}
                  </dt>
                  <dd>{c.actual}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h3>How it ended</h3>
            <p className="mn-inc-note">{detail.closeNote}</p>
            <dl className="mn-inc-facts">
              <div>
                <dt>Open for</dt>
                <dd data-bad={breach.resolution === 'referred' || undefined}>
                  {duration(breach.minutesOpen)} <span>median {directive.evidence.medianClear}</span>
                </dd>
              </div>
              <div>
                <dt>Threat level</dt>
                <dd data-bad={detail.threat <= 2 || undefined}>T{detail.threat}</dd>
              </div>
              <div>
                <dt>Signals</dt>
                <dd>{detail.signalCount}</dd>
              </div>
              <div>
                <dt>Handled by</dt>
                <dd>{detail.handledBy}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3>
              Also on this device <span className="mn-subtle">{sameDevice.length}</span>
            </h3>
            {sameDevice.length ? (
              <div className="mn-inc-also">
                {sameDevice.slice(0, ALSO_SHOWN).map((other) => (
                  <button key={other.id} onClick={() => onOpen(other)}>
                    <span className="mn-mono">{other.id}</span>
                    <span className="mn-truncate">{other.title}</span>
                    <span data-bad={other.resolution === 'referred' || undefined}>{RESOLUTION_LABEL[other.resolution]}</span>
                    <span>{shortDate(other.openedAt)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mn-inc-note">Nothing else on this device matched the directive.</p>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}

/** How long one stretch of the line took. Never less than a minute, so no stretch reads "0m". */
const between = (from: string, to: string) => duration(Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60_000)));

/** Where the line ends: what kind of breach this was, and what the directive does to it. */
function verdictFor(breach: RelatedBreach, hides: string): { tone?: 'bad'; Icon: LucideIcon; strong: string; rest: string } {
  const open = duration(breach.minutesOpen);
  if (breach.resolution === 'referred') {
    return { tone: 'bad', Icon: AlertTriangle, strong: 'A real breach.', rest: `It was referred and took ${open} to resolve. This directive ${hides} signals like it.` };
  }
  if (breach.resolution === 'worked') {
    return { Icon: Wrench, strong: 'Someone had to work this.', rest: `A minor fault, fixed in ${open}. This directive ${hides} signals like it.` };
  }
  return { Icon: BellOff, strong: 'Chatter.', rest: `Closed after ${open} with nothing done. This is what the directive is meant to hide.` };
}
