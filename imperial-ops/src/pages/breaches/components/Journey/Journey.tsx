/* The journey: the line every breach travels, and how far this one got.
 *
 *   Raised → Refits → Directives → Duplicates → Enrichment → Delivered
 *
 * Each checkpoint either lets the breach through or stops it. The line is lit as far as
 * the breach travelled, and the checkpoint where it ended is the one drawn large. What's
 * beyond it is faint: it never got there. Between two checkpoints is how long that step
 * took, which is the story in miniature: the checks are machines and take fractions of a
 * second, enrichment is people and takes minutes.
 *
 * It's a row of buttons, not a picture: pressing a checkpoint shows its evidence below.
 * On a narrow pane the row turns on its side and becomes a column.
 *
 * The journey can play. A bright dot rides the line from "Raised", the line fills in behind
 * it, and each checkpoint lights as it passes. What happens when it arrives depends on how
 * the journey ended, so the motion says what the words say:
 *
 *   gate     stopped on the way (held, silenced, folded, chatter): a gate snaps shut in
 *            front of it and the mark lands with a thud
 *   alarm    a real breach was silenced: the same stop, but it shakes, in red
 *   burst    enriched and delivered: it reaches the end and the mark blooms, with rays
 *   orbit    with the crew now: the mark stays open and a small dot circles it
 *
 * One more thing can happen on the way. A breach that fits a directive which isn't active is
 * not stopped at Directives, but it nearly was, and that's worth seeing: the gate there is drawn
 * open, in two halves the line runs between. When the journey plays the gate starts shut
 * and parts just as the dot reaches it. It is orange for a petitioned directive, red when the
 * breach was a real one (sanctioning the directive would have hidden it), and grey for a directive
 * that's been switched off.
 *
 * It's there to explain, and to be a little satisfying, so it plays when a breach is
 * opened with the pointer or from a link. It never plays for J and K: a breach picked from the keyboard is
 * there at once, because anything slower would lag behind the keys. The motion is all in
 * the CSS; this file only says whether to play it and gives each checkpoint its place in
 * the order (--i), which the CSS turns into a delay. */

import type { CSSProperties } from 'react';
import { RotateCcw } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
import { STATIONS, STATION_LABEL, clockFace, took } from '../../model/lifecycle';
import type { Lifecycle, StationId } from '../../model/types';
import './Journey.css';

export function Journey({
  life,
  play,
  picked,
  onPick,
  onReplay,
}: {
  life: Lifecycle;
  /** Play the journey as it appears (opened with the pointer), or show it at once (the keyboard). */
  play: boolean;
  /** The checkpoint whose evidence is showing. */
  picked: StationId;
  onPick: (station: StationId) => void;
  onReplay: () => void;
}) {
  const { stations } = life;
  // How the journey ended colours the checkpoint it ended at.
  const tone = life.end === 'silenced' && life.real ? 'bad' : life.end === 'delivered' ? 'through' : life.end === 'enriching' ? 'wait' : 'quiet';
  // …and decides what happens when the dot gets there.
  const arrival = { bad: 'alarm', through: 'burst', wait: 'orbit', quiet: 'gate' }[tone];
  // How many stretches of line the dot has to cross.
  const stop = stations.findIndex((s) => s.state === 'stopped' || s.state === 'current');
  // It fits a directive that isn't active: the gate at Directives was open, and it went through.
  const near = !life.directive || life.directive.status === 'active' ? undefined : life.directive.status === 'inactive' ? 'off' : life.real ? 'risky' : 'waiting';

  return (
    <div className="ic-journey-wrap" data-tone={tone} data-tour="ic-journey" style={{ '--stop': stop } as CSSProperties}>
      {/* The dot that rides the line. Only while playing: once it arrives it's gone. */}
      {play && stop > 0 && <span className="ic-traveller" aria-hidden />}
      <button className="mn-icon-btn ic-replay" onClick={onReplay} aria-label="Play the journey again" title="Play again">
        <RotateCcw size={14} />
      </button>
      <ol className="ic-journey" data-tone={tone} data-play={play || undefined} aria-label={`The journey: ${life.summary}`}>
        {stations.map((station, i) => {
          const before = stations[i - 1];
          const reached = station.state !== 'unreached';
          const open = station.id === 'directives' && station.state === 'passed' ? near : undefined;
          return (
            <li
              key={station.id}
              data-state={station.state}
              data-arrival={i === stop ? arrival : undefined}
              data-near={open}
              style={{ '--i': i } as CSSProperties}
            >
              {/* The stretch of line that leads here, with how long it took to cross. */}
              {i > 0 && (
                <span className="ic-leg" data-lit={reached || undefined} aria-hidden>
                  {reached && before?.at !== undefined && station.at !== undefined && <span>{took(station.at - before.at)}</span>}
                </span>
              )}
              <button className="ic-station" disabled={!reached} aria-pressed={station.id === picked} aria-controls="ic-stage" onClick={() => onPick(station.id)}>
                <i aria-hidden>
                  {/* What the arrival is made of: rays for a delivery, a circling dot while the crew has it. */}
                  {i === stop && arrival === 'burst' && <span className="ic-rays" />}
                  {i === stop && arrival === 'orbit' && <span className="ic-orbit" />}
                </i>
                {/* The gate that stopped it, just past the mark. It stays shut once the journey has played. */}
                {i === stop && (arrival === 'gate' || arrival === 'alarm') && <span className="ic-gate" aria-hidden />}
                {/* The gate that didn't: open, because the directive it fits isn't active. */}
                {open && <span className="ic-gate-open" aria-hidden />}
                <span className="ic-station-name">{STATION_LABEL[station.id]}</span>
                {reached ? (
                  <>
                    <span className="ic-station-verdict">{station.verdict}</span>
                    <time className="mn-mono">{clockFace(station.at!)}</time>
                  </>
                ) : (
                  <span className="ic-station-verdict">Never reached</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The journey while it's on its way. Every breach meets the same six checkpoints, so their
 *  places can be drawn before anything about this one is known: in the journey's own grid (and
 *  its column on a narrow pane), a shape where each mark, name, verdict and time will land, and
 *  where the time between two checkpoints will sit. Shapes only, sheened (mn-skel): no line and
 *  no dot, so it can't be read as a journey that stopped. */
export function JourneySkeleton() {
  return (
    <div className="ic-journey-wrap" data-skeleton data-tour="ic-journey" aria-hidden>
      <ol className="ic-journey">
        {STATIONS.map((station, i) => (
          <li key={station}>
            {i > 0 && <span className="mn-skel ic-skel-took" />}
            <div className="ic-station">
              <i className="mn-skel" data-shape="pill" />
              <span className="ic-station-name">
                <Word w={STATION_LABEL[station].length * 7.4} />
              </span>
              <span className="ic-station-verdict ic-skel-lines">
                <span className="mn-skel" style={{ width: 118 }} />
                <span className="mn-skel" style={{ width: 74 }} />
              </span>
              <time>
                <Word w={50} />
              </time>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
