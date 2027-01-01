/* The decision form: a written reason, the backtest while sanctioning, how long to turn the directive
 * on for, the low-confidence override, and submit. The state and checks live in useDecision;
 * this is the view.
 * It floats over the page in narrow layouts and sits in the rail (`docked`) in wide ones. */

import { AlertTriangle, Check, Flag, Loader } from 'lucide-react';
import { Labels } from '../../../../components/Labels';
import { Word } from '../../../../components/Skeleton';
import { NOW } from '../../../../lib/clock';
import { pct } from '../../../../lib/format';
import { crewById } from '../../data/mockData';
import type { Decision } from '../../hooks/useDecision';
import { useBacktest } from '../../hooks/useBacktest';
import { ACTION_DOING, ACTION_LABEL } from '../../model/labels';
import { LOW_CONFIDENCE, MIN_REASON, needsOverride, turnsOn } from '../../model/policy';
import type { Directive, DirectiveAction } from '../../model/types';
import { isUpcoming, startsLater, when } from '../../model/window';
import { HoldButton } from './HoldButton';
import { WindowField } from './WindowField';
import './Composer.css';

const PLACEHOLDER: Record<DirectiveAction, string> = {
  sanction: 'What did you verify in the evidence?',
  enforce: 'What did you verify in the evidence?',
  deny: 'Why is this pattern not safe to silence?',
  rescind: 'Why should these breaches page the crew again?',
};

/** What the button says while the fleet computer applies the decision. */
const doing = (verb: string) => (
  <>
    <Loader size={15} className="mn-composer-spin" aria-hidden /> {verb}…
  </>
);

export function Composer({
  directive,
  action,
  decision,
  via,
  docked,
}: {
  directive: Directive;
  action: DirectiveAction;
  decision: Decision;
  /** Opened with the keyboard: appear instantly. With the pointer: animate in. */
  via: 'key' | 'pointer';
  docked?: boolean;
}) {
  const on = turnsOn(action);
  // Rescinding a directive that's waiting for its window cancels the window.
  const cancelling = action === 'rescind' && isUpcoming(directive);
  // Turned on for a window that starts later, the directive waits: the form says "Schedule".
  const schedules = on && !!decision.directiveWindow && startsLater(decision.directiveWindow, NOW);
  const label = schedules ? 'Schedule' : ACTION_LABEL[action];
  const backtest = useBacktest(directive, on);
  const errors = decision.check?.errors ?? {};
  const length = decision.reason.trim().length;

  return (
    <form
      className="mn-composer"
      data-tour="composer"
      data-docked={docked || undefined}
      data-kind={on ? 'on' : 'off'}
      data-animate={via === 'pointer' || undefined}
      data-applying={decision.applying || undefined}
      aria-busy={decision.applying || undefined}
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="mn-composer-head">
        <div className="mn-composer-id">
          <div>
            <div className="mn-composer-title">{cancelling ? `Cancel ${directive.id}'s window` : `${label} ${directive.id}`}</div>
            <div className="mn-subtle">
              {cancelling
                ? `Stays off: it won't start silencing for ${crewById(directive.crewId).name} at ${when(directive.window!.start, NOW)}`
                : schedules
                  ? `Silences matching breaches for ${crewById(directive.crewId).name} while its window runs`
                  : `${on ? 'Starts silencing' : 'Stops silencing'} matching breaches for ${crewById(directive.crewId).name}`}
            </div>
          </div>
        </div>
        {on && (
          <div className="mn-backtest" aria-live="polite">
            {/* The two counts are on their way: their names are already in place, so nothing moves when they land. */}
            {!backtest && <span className="mn-sr">Fleet computer is backtesting 90 days…</span>}
            <div>
              <b>{backtest ? backtest.silenced : <Word w={24} />}</b>
              <span>hidden in 90d</span>
            </div>
            <div data-bad={(backtest && backtest.referred > 0) || undefined}>
              <b>{backtest ? backtest.referred : <Word w={12} />}</b>
              <span>referred</span>
            </div>
          </div>
        )}
      </div>

      {on && <WindowField decision={decision} />}

      {on && directive.flag && (
        <p className="mn-composer-flag">
          <Flag size={13} aria-hidden />
          <span>
            <b>{directive.flag.by}</b> marked this not chatter: “{directive.flag.note}”
          </span>
        </p>
      )}

      <label className="mn-field">
        <textarea
          autoFocus
          rows={3}
          readOnly={decision.applying}
          value={decision.reason}
          onChange={(e) => decision.setReason(e.target.value)}
          placeholder={cancelling ? 'Why should this window not run?' : PLACEHOLDER[action]}
          aria-label="Reason"
          aria-invalid={(decision.attempted && !!errors.reason) || undefined}
        />
        <span className="mn-field-foot">
          {decision.attempted && errors.reason ? (
            <span className="mn-bad">{errors.reason}</span>
          ) : (
            <span className="mn-subtle">Required</span>
          )}
          <span className="mn-counter" data-ok={length >= MIN_REASON || undefined}>
            {length >= MIN_REASON ? <Check size={12} strokeWidth={2.5} /> : `${length}/${MIN_REASON}`}
          </span>
        </span>
      </label>

      {needsOverride(directive, action) && (
        <div className="mn-override" data-invalid={(decision.attempted && !!errors.override) || undefined}>
          <AlertTriangle size={15} className="mn-override-icon" />
          <div className="mn-override-text">
            <strong>Low confidence override</strong>
            <span>
              {pct(directive.confidence)} is below the {pct(LOW_CONFIDENCE)} floor. This directive may hide real breaches.
            </span>
          </div>
          <HoldButton done={decision.override} onDone={() => decision.setOverride(true)} />
        </div>
      )}

      <div className="mn-composer-foot">
        <button type="button" className="mn-btn mn-btn-ghost" onClick={decision.close} disabled={decision.applying}>
          {cancelling ? 'Keep window' : 'Cancel'}
        </button>
        {/* Submits from the click, not the form: Enter clicks it too, and e.detail is 0 when a key did. */}
        <button
          type="submit"
          className="mn-btn"
          data-variant={on ? 'primary' : 'danger'}
          disabled={!decision.check?.ok}
          data-applying={decision.applying || undefined}
          onClick={(e) => decision.submit(e.detail ? 'pointer' : 'key')}
        >
          <Labels
            show={decision.applying ? (schedules ? 'scheduling' : 'doing') : schedules ? 'schedule' : 'do'}
            labels={{
              do: cancelling ? 'Cancel window' : `${ACTION_LABEL[action]} directive`,
              doing: doing(cancelling ? 'Cancelling' : ACTION_DOING[action]),
              // Only a directive being turned on can wait for a later window.
              schedule: on && 'Schedule directive',
              scheduling: on && doing('Scheduling'),
            }}
          />
        </button>
      </div>
    </form>
  );
}
