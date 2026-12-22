/* The picked window's refit plan, in the rail.
 *
 * A refit on its own only says what work is planned; it holds nothing back. A plan is what
 * softens the dispatches filed against what the refit covers while the work runs. So this
 * section says what happens to those dispatches now:
 *
 *   no plan   they page as usual, and how many have so far. The one white button: Plan
 *             refit (M), which opens the form in place of the section.
 *   a plan    what it does, in one sentence; who set it and why; its tally; and every dispatch
 *             filed against the refit with what the plan made of it. A held one can be sent
 *             to the queue early. If the work outruns the plan, it says so: new dispatches page
 *             again, and another hour is one press away.
 *
 * Softened, never hidden: every dispatch stays filed and listed here, and a P1 always pages. */

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { usePlansStore } from '../../hooks/usePlansStore';
import type { PlanForm } from '../../hooks/usePlanForm';
import { FATE_TONE, SOFT, fades, planEnd, planLive, planStart, tallyOf, verdictOf, workEnd, workLevel, type Fate, type Tally } from '../../model/plans';
import type { Refit, RefitPlan as Plan, PlanDispatch } from '../../model/types';
import { HOUR, UNASSIGNED, crewOf, hourLabel, howLong, inPlace, when } from '../../model/refits';
import { PlanFormView } from './PlanForm';
import { Words } from '../Words';
import './RefitPlan.css';

/** How many dispatches to list before "Show all". */
const SHOWN = 6;

export function RefitPlan({ refit: w, plan, dispatches, now, form }: { refit: Refit; plan?: Plan; dispatches: PlanDispatch[]; now: number; form: PlanForm }) {
  const { end, cancel, extend, send } = usePlansStore();
  const [all, setAll] = useState(false);
  const crew = crewOf(w.crewId);
  const grouped = crew.id !== UNASSIGNED;

  if (form.refitKey === w.key && form.draft) {
    return (
      <section className="cw-plan" data-tour="cw-plan" aria-label="Refit plan">
        <PlanFormView refit={w} form={form} dispatches={dispatches} now={now} />
      </section>
    );
  }

  const live = !!plan && planLive(plan, now);
  const before = !!plan && now < planStart(plan);
  const shown = all ? dispatches : dispatches.slice(0, SHOWN);

  return (
    <section className="cw-plan" data-tour="cw-plan" aria-label="Refit plan">
      <div className="cw-plan-head">
        <h3>Refit plan</h3>
        {plan && <span className="mn-mono mn-subtle">{plan.id}</span>}
        {plan && <PlanState plan={plan} now={now} />}
        <span className="cw-plan-grow" />
        {plan && (live || before) && (
          <>
            <button className="mn-btn mn-btn-ghost" onClick={() => form.open(w, plan, now, 'pointer')}>
              Change
            </button>
            {before ? (
              <button className="mn-btn" onClick={() => cancel(w.key)}>
                Cancel plan
              </button>
            ) : (
              <button className="mn-btn" onClick={() => end(w.key, now)}>
                End plan
              </button>
            )}
          </>
        )}
      </div>

      {!plan &&
        (w.closedAt ? (
          <p className="cw-plan-say">
            No plan covered it, so {dispatches.length ? <>its <b>{dispatches.length}</b> {dispatches.length === 1 ? 'dispatch' : 'dispatches'} hailed as usual</> : 'anything filed would have hailed as usual'}.
          </p>
        ) : (
          <>
            <p className="cw-plan-say">
              No plan, so dispatches filed against <span className="mn-mono cw-plan-device">{w.devices}</span> page {grouped ? <b>{crew.name}</b> : 'someone'} as usual.
              {dispatches.length > 0 && (
                <>
                  {' '}
                  So far in this refit, <b>{dispatches.length}</b> {dispatches.length === 1 ? 'has' : 'have'}.
                </>
              )}
            </p>
            <button className="mn-btn cw-plan-start" data-variant="primary" onClick={() => form.open(w, undefined, now, 'pointer')}>
              Plan refit <kbd>M</kbd>
            </button>
          </>
        ))}

      {plan && (
        <>
          <p className="cw-plan-say">
            <Summary plan={plan} now={now} queue={grouped ? `the ${crew.name} queue` : 'the queue'} />
          </p>
          <p className="cw-plan-by">
            Set by {plan.by}: “{plan.reason}”
          </p>

          {/* The work outlived the plan: say so, because new dispatches page again. */}
          {inPlace(w, now) && now >= workEnd(plan) && (
            <div className="cw-callout cw-plan-late">
              <AlertTriangle size={14} />
              <span>
                <strong>The work is running late.</strong> The plan stopped softening at {hourLabel(workEnd(plan))}, so new dispatches page as usual.
              </span>
              <button className="mn-btn" onClick={() => extend(w.key, now, HOUR)}>
                Extend an hour
              </button>
            </div>
          )}

          {!before && <TallyWell tally={tallyOf(dispatches, plan, now)} live={live} />}
        </>
      )}

      {dispatches.length > 0 && (
        <>
          <ul className="cw-dispatches" aria-label="Dispatches filed against it">
            {shown.map((t) => (
              <DispatchRow key={t.id} dispatch={t} plan={plan} now={now} onSend={() => send(w.key, t.id, now)} />
            ))}
          </ul>
          {dispatches.length > SHOWN && (
            <button className="mn-btn mn-btn-ghost cw-dispatches-more" onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `Show all ${dispatches.length}`}
            </button>
          )}
        </>
      )}

      {(plan || !w.closedAt) && <p className="cw-plan-never">Every dispatch is still filed and can be found. Nothing is hidden, and a P1 always pages.</p>}
    </section>
  );
}

/** Where the plan is in its life, as a badge. */
function PlanState({ plan, now }: { plan: Plan; now: number }) {
  const label =
    now < planStart(plan) ? `Starts ${when(planStart(plan), now)}` : now >= planEnd(plan) ? 'Ended' : now >= workEnd(plan) ? 'Fading out' : 'In place';
  const tone = planLive(plan, now) ? 'green' : undefined;
  return (
    <span className="cw-plan-state">
      <i className="cw-plan-dot" data-tone={tone} aria-hidden />
      {label}
    </span>
  );
}

/** What the plan does, as a sentence, in the tense of where it is in its life. */
function Summary({ plan, now, queue }: { plan: Plan; now: number; queue: string }) {
  const tense = now < planStart(plan) ? 'future' : now < workEnd(plan) ? 'now' : 'past';
  const soft = workLevel(plan, now);
  const devices = <span className="mn-mono cw-plan-device">{plan.devices.join(', ')}</span>;
  const until = <b>{when(workEnd(plan), now)}</b>;
  const holds = plan.stretches.some((s) => s.soft === 'hold');
  const settle = plan.settle ? howLong(plan.settle) : '';

  const opening =
    tense === 'future' ? (
      <>
        From {when(planStart(plan), now)} until {until}, dispatches filed against {devices} will be {SOFT[soft].is}, and nobody will be hailed.
      </>
    ) : tense === 'now' ? (
      <>
        Until {until}, dispatches filed against {devices} are {SOFT[soft].is}, and nobody is hailed.
      </>
    ) : (
      <>
        From {hourLabel(planStart(plan))} to {until}, dispatches filed against {devices} were {SOFT[soft].was}, and nobody was hailed.
      </>
    );

  return (
    <>
      {opening}
      {fades(plan) &&
        (now >= planEnd(plan)
          ? ' For half an hour after, new ones were marked as expected.'
          : tense === 'past'
            ? ` Until ${hourLabel(planEnd(plan))}, new ones are marked as expected while it fades out.`
            : ' Then for half an hour, new ones are marked as expected.')}
      {holds &&
        (tense === 'past'
          ? ` Anything still held when the work ended ${settle ? `got ${settle} to clear on its own, then went` : 'went straight'} to ${queue}.`
          : ` Anything still held when the work ends ${settle ? `gets ${settle} to clear on its own, then goes` : 'goes straight'} to ${queue}.`)}
    </>
  );
}

/** The plan's tally: a metric well, with only the numbers that matter in their colour. */
function TallyWell({ tally, live }: { tally: Tally; live: boolean }) {
  const cells: { label: string; n: number; tone?: string }[] = [
    { label: 'Filed in the plan', n: tally.filed },
    { label: live ? 'Held now' : 'Held', n: tally.held, tone: tally.held ? 'amber' : undefined },
    { label: 'Cleared on their own', n: tally.cleared },
    { label: 'Sent to the queue', n: tally.sent, tone: tally.sent ? 'orange' : undefined },
    { label: 'P1, hailed anyway', n: tally.hailed, tone: tally.hailed ? 'red' : undefined },
  ];
  if (tally.marked + tally.lowered) cells.splice(2, 0, { label: 'Marked or lowered', n: tally.marked + tally.lowered });
  return (
    <div className="cw-plan-well" role="group" aria-label="What the plan has done">
      {cells.map((c) => (
        <div key={c.label}>
          <b data-tone={c.tone}>{c.n}</b>
          <span>{c.label}</span>
        </div>
      ))}
    </div>
  );
}

/** One line on what became of a dispatch, e.g. "Held until 18:30". */
function fateLine(t: PlanDispatch, plan: Plan | undefined, now: number) {
  const v = verdictOf(t, plan, now);
  const said: Record<Fate, string> = {
    hails: 'Hailed as usual',
    hailed: 'P1, hailed anyway',
    marked: 'In the queue, marked',
    lowered: `In the queue at T${Math.min(4, t.threat + 1)}`,
    held: `Held until ${hourLabel(v.at ?? now)}`,
    cleared: `Cleared on its own after ${howLong((v.at ?? now) - t.filedAt)}`,
    sent: `Sent to the queue at ${hourLabel(v.at ?? now)}`,
  };
  return said[v.fate];
}

function DispatchRow({ dispatch: t, plan, now, onSend }: { dispatch: PlanDispatch; plan?: Plan; now: number; onSend: () => void }) {
  const v = verdictOf(t, plan, now);
  return (
    <li className="cw-dispatch" data-fate={v.fate}>
      <i className="cw-plan-dot" data-tone={FATE_TONE[v.fate]} aria-hidden />
      <span className="cw-dispatch-main">
        <span className="cw-dispatch-title mn-truncate">{t.title}</span>
        <span className="cw-dispatch-meta mn-truncate">
          <span className="mn-mono">{t.id}</span> · T{t.threat} · filed {hourLabel(t.filedAt)}
        </span>
      </span>
      <span className="cw-dispatch-fate" data-tone={FATE_TONE[v.fate]}>
        {fateLine(t, plan, now)}
      </span>
      {v.fate === 'held' && (
        <button className="mn-btn mn-btn-ghost cw-dispatch-send" onClick={onSend} title="Send it to the queue now">
          Send now
        </button>
      )}
    </li>
  );
}

/** The section while the refit is on its way, laid out as it is with a plan in place: what it does,
 *  who set it, the tally, and the dispatches it caught. */
export function RefitPlanSkeleton() {
  return (
    <section className="cw-plan">
      <div className="cw-plan-head">
        <h3>Refit plan</h3>
        <span className="mn-mono mn-subtle">
          <Word w={58} />
        </span>
        <span className="mn-skel" data-shape="pill" style={{ width: 79, height: 24 }} />
        <span className="cw-plan-grow" />
        <span className="mn-btn mn-btn-ghost">
          <Word w={47} />
        </span>
        <span className="mn-skel cw-plan-skel-btn" data-shape="card" />
      </div>
      <p className="cw-plan-say">
        <Words widths={[88, 130, 150, 120, 96, 148, 84, 140, 142, 130, 118, 118, 72]} />
      </p>
      <p className="cw-plan-by">
        <Words widths={[130, 160, 60, 120, 110, 124]} />
      </p>
      <div className="cw-plan-well">
        {[
          [48, 34],
          [48],
          [50, 46],
          [46, 38],
          [48, 40],
        ].map((label, i) => (
          <div key={i}>
            <b>
              <Word w={12} />
            </b>
            <span>
              <Words widths={label} />
            </span>
          </div>
        ))}
      </div>
      <ul className="cw-dispatches">
        {Array.from({ length: SHOWN }, (_, i) => (
          <li key={i} className="cw-dispatch">
            <span className="mn-skel" data-shape="pill" style={{ width: 8, height: 8 }} />
            <span className="cw-dispatch-main">
              <span className="cw-dispatch-title mn-truncate">
                <Word w={spread(i, 180, 214)} />
              </span>
              <span className="cw-dispatch-meta mn-truncate">
                <Word w={146} />
              </span>
            </span>
            <span className="cw-dispatch-fate">
              <Word w={spread(i + 2, 130, 156)} />
            </span>
          </li>
        ))}
      </ul>
      <span className="mn-btn mn-btn-ghost cw-dispatches-more">
        <Word w={58} />
      </span>
      <p className="cw-plan-never">
        <Words widths={[110, 120, 96, 136]} />
      </p>
    </section>
  );
}
