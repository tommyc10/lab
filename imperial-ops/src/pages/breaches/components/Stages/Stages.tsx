/* Why, at one checkpoint: the evidence for what it decided. Pressing a checkpoint on the journey
 * shows its own; the page opens on the one where the journey ended.
 *
 * The enrichment section is the dispatch before and after: what it said when it was raised,
 * and what the Imperial Ops crew added. */

import type { ReactNode } from 'react';
import { AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
import { crewById } from '../../../directives/data/mockData';
import { statusLabel } from '../../../directives/model/labels';
import { REACHED, STATIONS, STATION_LABEL, clockFace, took } from '../../model/lifecycle';
import type { End, Lifecycle, StationId } from '../../model/types';
import './Stages.css';

export function Stage({ life, station, activeDirectives, onOpenDirective, onOpenRefit, onOpenBreach }: {
  life: Lifecycle;
  /** The checkpoint to explain. */
  station: StationId;
  /** How many directives are switched on, for "checked against 8 active directives". */
  activeDirectives: number;
  onOpenDirective: (directiveId: string) => void;
  onOpenRefit: (refitId: string) => void;
  onOpenBreach: (breachId: string) => void;
}) {
  const { breach, directive } = life;
  const crew = crewById(life.crewId);

  const body: Record<StationId, ReactNode> = {
    raised: (
      <>
        <p>
          A sensor raised it on <span className="mn-mono">{breach.device}</span> at T{life.raisedAt}, from {life.signalCount}{' '}
          {life.signalCount === 1 ? 'signal' : 'signals'}. Nothing was known about it yet beyond its title and where it came from.
        </p>
      </>
    ),

    refits: life.refit ? (
      <p>
        It was raised while{' '}
        <button className="ic-link" onClick={() => onOpenRefit(life.refit!.id)}>
          <span className="mn-mono">{life.refit.id}</span> {life.refit.name}
          <ArrowUpRight size={12} />
        </button>{' '}
        was in place for {crew.name}. Signals from the things being worked on are expected, so it was held back and nobody was told.
      </p>
    ) : (
      <p>No refit covered {breach.device} when it was raised, so this wasn't planned work.</p>
    ),

    directives: directive ? (
      <>
        <p>
          It fits{' '}
          <button className="ic-link" onClick={() => onOpenDirective(directive.id)}>
            <span className="mn-mono">{directive.id}</span> {directive.name}
            <ArrowUpRight size={12} />
          </button>
          , which is {statusLabel(directive).toLowerCase()}.{' '}
          {directive.status === 'active' ? 'An active directive silences what it fits, so the journey ended here.' : 'Only an active directive silences, so it carried on.'}
        </p>
        {/* Each condition as the directive wrote it, then the value this breach had. */}
        <dl className="ic-match">
          {life.matched.map((c) => (
            <div key={c.field}>
              <dt>
                {c.field} <span className="mn-subtle">{c.op}</span> {c.value}
              </dt>
              <dd>{c.actual}</dd>
            </div>
          ))}
        </dl>
        {life.real && (
          <div className="ic-callout" data-tone={directive.status === 'active' ? 'bad' : undefined}>
            <AlertTriangle size={14} />
            <span>
              {directive.status === 'active' ? (
                <>
                  <strong>This was a real breach, and the directive hid it.</strong> Someone had to work it. The directive is matching more than chatter.
                </>
              ) : (
                <>
                  <strong>This was a real breach.</strong> Had {directive.id} been active, it would have been silenced here and never reached anyone.
                </>
              )}
            </span>
            <button className="mn-link" onClick={() => onOpenDirective(directive.id)}>
              Review
            </button>
          </div>
        )}
      </>
    ) : (
      <p>
        Checked against {activeDirectives} active {activeDirectives === 1 ? 'directive' : 'directives'}. None fit, and none are petitioned for it. Nothing says this is
        chatter.
      </p>
    ),

    duplicates: life.foldedInto ? (
      <p>
        The same fault on the same device was already open as{' '}
        <button className="ic-link" onClick={() => onOpenBreach(life.foldedInto!)}>
          <span className="mn-mono">{life.foldedInto}</span>
          <ArrowUpRight size={12} />
        </button>
        . This one was added to it instead of paging anyone a second time.
      </p>
    ) : (
      <p>Nothing like it was open on {breach.device}, so it stood as its own breach.</p>
    ),

    enrichment: life.enrichment ? (
      <>
        <p>
          {life.enrichment.doneAt ? (
            <>
              It wasn't chatter, so it went to the Imperial Ops crew. <strong>{life.enrichment.by}</strong> enriched it in{' '}
              {took(life.enrichment.doneAt - life.enrichment.sentAt)}, so the owner got a dispatch they could act on.
            </>
          ) : (
            <>
              It isn't chatter, so it's with the Imperial Ops crew. <strong>{life.enrichment.by}</strong> picked it up and is enriching it now.
            </>
          )}
        </p>
        {/* The dispatch, before and after. */}
        <div className="ic-diff" role="table" aria-label="The dispatch as raised, and after enrichment">
          <div className="ic-diff-head" role="row">
            <span role="columnheader">Field</span>
            <span role="columnheader">As raised</span>
            <span role="columnheader">After enrichment</span>
          </div>
          {life.enrichment.fields.map((field) => (
            <div key={field.label} role="row" data-waiting={field.after === undefined || undefined}>
              <span role="cell">{field.label}</span>
              <span role="cell">{field.before}</span>
              <span role="cell">{field.after ?? 'Not yet'}</span>
            </div>
          ))}
        </div>
      </>
    ) : (
      <p>
        It passed every check, but it cleared on its own after {took(breach.minutesOpen * 60_000)}, before anyone triaged it. Nothing was sent
        to the Imperial Ops crew, because there was nothing left to enrich.
      </p>
    ),

    delivered: (
      <>
        <p>
          Handed to {crew.name} at T{life.threat}, with everything the crew added.
        </p>
        <ol className="ic-steps">
          {life.steps.map((step) => (
            <li key={step.at}>
              <time className="mn-mono">{clockFace(step.at)}</time>
              <span>
                <strong>{step.actor}</strong> {step.text}
              </span>
            </li>
          ))}
        </ol>
      </>
    ),
  };

  return (
    <section className="ic-stage" id="ic-stage" data-tour="ic-stages" aria-live="polite">
      <h3>{STATION_LABEL[station]}</h3>
      <div className="ic-stage-body">{body[station]}</div>
    </section>
  );
}

/** The evidence while the journey is on its way: the last checkpoint the breach reached, as tall as
 *  what lands in it. How it ended (the list row knows) decides which that is: a silenced one's
 *  directive shows its conditions, an enriched one has the dispatch before and after, a delivered
 *  one its steps. Opened by its number alone, nothing is known yet, so a plain one stands in. */
export function StageSkeleton({ end, directive, real }: { end?: End; directive?: boolean; real?: boolean }) {
  const station = STATIONS[(end ? REACHED[end] : 1) - 1]!;
  // Lines of finding per checkpoint, and what else lands under them.
  const lines: Record<StationId, number> = {
    raised: 2,
    refits: end === 'held' ? 2 : 1,
    directives: directive ? 2 : 1,
    duplicates: end === 'folded' ? 2 : 1,
    enrichment: 2,
    delivered: 1,
  };
  const extra: Partial<Record<StationId, ReactNode>> = {
    directives: directive && (
      <>
      <dl className="ic-match">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <dt>
              <Word w={150 - i * 30} />
            </dt>
            <dd>
              <Word w={90 + i * 20} />
            </dd>
          </div>
        ))}
      </dl>
      {real && (
        <div className="ic-callout">
          <span className="mn-skel" data-shape="pill" style={{ width: 14, height: 14 }} />
          <span className="ic-skel-para">
            <span className="mn-skel" style={{ width: '96%' }} />
            <span className="mn-skel" style={{ width: '62%' }} />
          </span>
        </div>
      )}
      </>
    ),
    enrichment: (end === 'enriching' || end === 'delivered') && (
      <div className="ic-diff">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className={i === 0 ? 'ic-diff-head' : undefined}>
            <span>
              <Word w={i === 0 ? 34 : 70 + ((i * 17) % 40)} />
            </span>
            <span>
              <Word w={i === 0 ? 60 : 56 + ((i * 11) % 30)} />
            </span>
            <span>
              <Word w={i === 0 ? 96 : `${50 + ((i * 23) % 40)}%`} />
            </span>
          </div>
        ))}
      </div>
    ),
    delivered: (
      <ol className="ic-steps">
        {[0, 1].map((i) => (
          <li key={i}>
            <time>
              <Word w={40} />
            </time>
            <span>
              <Word w={200 - i * 40} />
            </span>
          </li>
        ))}
      </ol>
    ),
  };

  return (
    <section className="ic-stage" data-skeleton data-tour="ic-stages" aria-hidden>
      <h3>
        <Word w={STATION_LABEL[station].length * 8.6} />
      </h3>
      <div className="ic-stage-body">
        <div className="ic-skel-para">
          <span className="mn-skel" style={{ width: lines[station] > 1 ? '94%' : '72%' }} />
          {lines[station] > 1 && <span className="mn-skel" style={{ width: '56%' }} />}
          {/* On a narrow pane the words wrap to one line more. */}
          <span className="mn-skel ic-skel-narrow" style={{ width: '44%' }} />
        </div>
        {extra[station]}
      </div>
    </section>
  );
}
