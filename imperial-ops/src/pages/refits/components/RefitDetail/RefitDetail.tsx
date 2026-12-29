/* The picked refit, in the rail: what it is and why, its timeline, what it covers, how
 * many signals it has held back, its refit plan, and anything else in place for the
 * same crew at the same time. */

import { useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Word, Words } from '../../../../components/Skeleton';
import { num } from '../../../../lib/format';
import type { Refit } from '../../model/types';
import { HOUR, STATUS_LABEL, UNASSIGNED, crewOf, heldTotal, hourLabel, howLong, statusOf, timing, when } from '../../model/refits';

import './RefitDetail.css';

export function RefitDetail({
  refit: w,
  now,
  timeline,
  plan,
}: {
  refit: Refit | null;
  now: number;
  /** What else is in place for the same crew meanwhile (see RefitLanes), when anything is. */
  timeline?: ReactNode;
  /** The window's refit plan (see RefitPlan), under its timeline. */
  plan?: ReactNode;
}) {
  if (!w) {
    return (
      <section className="cw-detail" data-tour="cw-detail">
        <p className="cw-note">Pick a refit to see what it covers.</p>
      </section>
    );
  }

  const crew = crewOf(w.crewId);
  const grouped = crew.id !== UNASSIGNED;
  const status = statusOf(w, now);
  // Only the facts the source actually has. A missing one is left out, not marked "unavailable".
  const facts = [
    ['Repeats', w.schedule],
    ['Planned length', howLong(w.plannedEnd - w.start)],
    ['Raised by', w.raisedBy],
    ['Sanctioned by', w.sanctionedBy],
  ].filter(([, value]) => value);

  return (
    <section className="cw-detail" data-tour="cw-detail">
      <div className="cw-detail-top">
        <span className="mn-mono mn-subtle">{w.id}</span>
        <span className="cw-badge" data-status={status}>
          <i data-status={status} aria-hidden />
          {STATUS_LABEL[status]}
        </span>
      </div>
      <h2>{w.name}</h2>
      <p className="cw-reason">{w.reason}</p>

      {status === 'overrunning' && (
        <div className="cw-callout">
          <AlertTriangle size={14} />
          <span>
            <strong>Past its planned end by {howLong(now - w.plannedEnd)}.</strong> It's still holding signals back
            {grouped ? ` for ${crew.name}` : ''}. Either the work is running late or nobody closed the refit.
          </span>
        </div>
      )}

      <Run refit={w} now={now} />
      {timeline}

      {plan}

      <div className="cw-detail-grid">
        <div>
          <h3>Covers</h3>
          {/* Written like a directive's conditions, because it works the same way: signals that fit are held back. */}
          <div className="cw-code">
            <div>
              <span className="cw-code-kw">where</span> device <span className="cw-code-kw">matches</span> <span className="cw-code-val">{w.devices}</span>
            </div>
            {grouped && (
              <div>
                <span className="cw-code-kw">{'  and'}</span> crew <span className="cw-code-kw">=</span>{' '}
                <span className="cw-code-val">{crew.name}</span>
              </div>
            )}
          </div>
        </div>

        <div>
          <h3>Details</h3>
          <dl className="cw-facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** The window's run, start to end, as one picture: how far through it is, and how many
 *  signals it held back in each half hour so far. The time still to come is drawn empty,
 *  so the columns stop where "now" is. Time past the planned end is orange.
 *  One series, so no legend: the heading names it. */
function Run({ refit: w, now }: { refit: Refit; now: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const status = statusOf(w, now);
  const started = status !== 'upcoming';
  const half = HOUR / 2;

  // The run ends at the planned end, or later if it ran (or is running) past it.
  const end = Math.max(w.plannedEnd, w.closedAt ?? (started ? now : 0));
  const slots = Math.max(1, Math.ceil((end - w.start) / half));
  // No counts at all (nobody keeps them): the picture is just the track, and nothing is said about signals.
  const held = w.held ?? [];
  const counted = w.held !== undefined;
  const max = Math.max(1, ...held);
  /** How far along the run a moment is, 0 to 1. */
  const along = (ms: number) => Math.min(1, Math.max(0, (ms - w.start) / (slots * half)));
  const reached = along(w.closedAt ?? now);
  const planned = along(w.plannedEnd);
  /** It ran past its planned end, so the picture's right edge is later than that. */
  const late = planned < 1;

  return (
    <div className="cw-run" data-tour="cw-run">
      <div className="cw-run-head">
        <span>
          <span className="mn-subtle">{started ? 'Started' : 'Starts'}</span> {when(w.start, now)}
        </span>
        <b data-status={status}>{timing(w, now)}</b>
        {/* The right-hand label names whatever the right edge of the picture is. */}
        <span>
          <span className="mn-subtle">{status === 'ended' ? 'Closed' : status === 'overrunning' ? 'Now' : 'Planned end'}</span>{' '}
          {when(status === 'overrunning' ? now : (w.closedAt ?? w.plannedEnd), now)}
        </span>
      </div>

      <div
        className="cw-run-plot"
        data-late={late || undefined}
        // Nothing to draw before it starts: only the empty track is shown.
        hidden={!started || !counted}
        role="img"
        aria-label={`${heldTotal(w)} signals held back since it started, in half hours.`}
        onPointerLeave={() => setHover(null)}
      >
        {Array.from({ length: slots }, (_, i) => (
          // Each half hour is a full-height strip, so it's easy to point at; the column inside is the value.
          <div key={i} onPointerEnter={() => setHover(i)} data-hover={hover === i || undefined} data-over={w.start + i * half >= w.plannedEnd || undefined}>
            {i < held.length && <span style={{ height: `${Math.max(4, (held[i] / max) * 100)}%` }} />}
          </div>
        ))}
        {/* Where the planned end falls, when the run went past it. */}
        {late && (
          <i className="cw-run-planned" style={{ left: `${planned * 100}%` }}>
            <span>Planned end {hourLabel(w.plannedEnd)}</span>
          </i>
        )}
      </div>

      {/* The track under the columns: filled as far as the run has got. */}
      <div className="cw-run-track" aria-hidden>
        {started && <span data-status={status === 'ended' ? 'ended' : 'active'} style={{ width: `${Math.min(reached, planned) * 100}%` }} />}
        {started && reached > planned && <span data-status="overrunning" style={{ left: `${planned * 100}%`, width: `${(reached - planned) * 100}%` }} />}
      </div>

      <div className="cw-run-foot" hidden={!counted}>
        {hover !== null && hover < held.length ? (
          <span>
            <b>{held[hover]}</b> held back, {hourLabel(w.start + hover * half)} to {hourLabel(w.start + (hover + 1) * half)}
          </span>
        ) : started ? (
          <span>
            <b>{num(heldTotal(w))}</b> {heldTotal(w) === 1 ? 'signal' : 'signals'} held back {status === 'ended' ? 'in all' : 'so far'}
          </span>
        ) : (
          <span>
            {w.lastRunHeld
              ? `Nothing held back yet. Its last run held back ${num(w.lastRunHeld)} signals.`
              : 'Nothing held back yet. This is its first run, so there is no last time to go by.'}
          </span>
        )}
      </div>
    </div>
  );
}

/** The rail while a linked refit is on its way. The address already says which one, so its number is
 *  real, and so are the headings every refit has; the rest is shapes in the same layout. What only
 *  some refits have (running late) isn't guessed at. */
export function RefitDetailSkeleton({ id, plan }: { id: string; plan: ReactNode }) {
  return (
    <section className="cw-detail" aria-hidden inert>
      <div className="cw-detail-top">
        <span className="mn-mono mn-subtle">{id}</span>
        <span className="mn-skel" data-shape="pill" style={{ width: 84, height: 24 }} />
      </div>
      <h2>
        <Word w={196} />
      </h2>
      <p className="cw-reason">
        <Words widths={[130, 150, 110, 90, 160]} />
      </p>

      <div className="cw-run">
        <div className="cw-run-head">
          {[83, 72, 112].map((w) => (
            <span key={w}>
              <Word w={w} />
            </span>
          ))}
        </div>
        {/* A panel, not columns: how many signals it held back, only the refit knows. */}
        <div className="cw-run-plot">
          <div className="mn-skel" data-shape="card" />
        </div>
        <div className="cw-run-track">
          <i className="mn-skel" style={{ height: '100%' }} />
        </div>
        <div className="cw-run-foot">
          <Word w={154} />
        </div>
      </div>

      {plan}

      <div className="cw-detail-grid">
        <div>
          <h3>Covers</h3>
          <div className="cw-code">
            <div>
              <span className="cw-code-kw">where</span> device <span className="cw-code-kw">matches</span> <Word w={90} />
            </div>
            <div>
              {'  '}
              <Word w={172} />
            </div>
          </div>
        </div>

        <div>
          <h3>Details</h3>
          <dl className="cw-facts">
            {[
              [45, 46],
              [83, 40],
              [54, 103],
              [72, 106],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>
                  <Word w={label} />
                </dt>
                <dd>
                  <Word w={value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
