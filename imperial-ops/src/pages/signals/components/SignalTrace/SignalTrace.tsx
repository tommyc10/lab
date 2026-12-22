/* One signal, and what happened to it, in the order it happened: it arrived, the directives were
 * checked, and it was hidden, folded or sent to a person. If a petitioned directive fits it, this
 * is where the page says what sanctioning that directive would have done to this exact signal. */

import { Fragment } from 'react';
import { AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
import { crewById } from '../../../directives/data/mockData';
import { statusLabel } from '../../../directives/model/labels';
import { OUTCOME_LABEL, SEVERITY_LABEL } from '../../model/labels';
import type { StreamSignal } from '../../model/types';
import './SignalTrace.css';

const clockFace = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function SignalTrace({
  signal,
  following,
  activeDirectives,
  onOpenDirective,
}: {
  signal: StreamSignal | null;
  /** Nothing is picked, so this is showing the latest signal to reach an officer. */
  following: boolean;
  /** How many directives are switched on, for "checked against 8 active directives". */
  activeDirectives: number;
  onOpenDirective: (directiveId: string) => void;
}) {
  if (!signal) {
    return (
      <section className="al-trace" data-tour="al-trace">
        <h2>Signal</h2>
        <p className="al-note">Nothing has reached an officer in this stretch. Pick any signal to see what happened to it.</p>
      </section>
    );
  }

  const crew = crewById(signal.crewId);
  const { directive } = signal;
  const hidden = signal.outcome === 'hidden';

  return (
    <section className="al-trace" data-tour="al-trace">
      <h2>
        {following ? 'Latest to reach an officer' : 'Signal'}
        <span className="mn-mono mn-subtle">{signal.id}</span>
      </h2>

      <div className="al-trace-head">
        <i data-kind={signal.outcome} aria-hidden />
        <div>
          <div className="al-trace-title">{signal.title}</div>
          <div className="al-trace-sub">
            {OUTCOME_LABEL[signal.outcome]} · {SEVERITY_LABEL[signal.severity]} · {crew.name}
          </div>
        </div>
      </div>

      {signal.wouldHide && directive && (
        <div className="al-callout" data-tone={signal.outcome === 'hailed' ? 'bad' : undefined}>
          <AlertTriangle size={14} />
          <span>
            {signal.outcome === 'hailed' ? (
              <>
                <strong>This one hailed someone.</strong> <span className="mn-mono">{directive.id}</span> is petitioned, and it fits. Sanctioning it
                would have hidden this signal.
              </>
            ) : (
              <>
                <span className="mn-mono">{directive.id}</span> is petitioned, and it fits. Sanctioning it would hide signals like this one.
              </>
            )}
          </span>
          <button className="mn-link" onClick={() => onOpenDirective(directive.id)}>
            Review
          </button>
        </div>
      )}

      <ol className="al-steps">
        <li>
          <div className="al-step-head">
            <strong>Received</strong>
            <time className="mn-mono mn-subtle">{clockFace(signal.at)}</time>
          </div>
          <p>
            {signal.source} raised it on <span className="mn-mono">{signal.device}</span>.
          </p>
        </li>
        <li>
          <div className="al-step-head">
            <strong>Directives checked</strong>
          </div>
          {directive ? (
            <p>
              {hidden ? 'It fits ' : 'No active directive fits. It would fit '}
              <button className="al-directive-link" onClick={() => onOpenDirective(directive.id)}>
                <span className="mn-mono">{directive.id}</span> {directive.name}
                <ArrowUpRight size={12} />
              </button>
              {hidden ? ', which is active.' : `, which is ${statusLabel(directive).toLowerCase()}.`}
            </p>
          ) : (
            <p>
              Checked against {activeDirectives} active {activeDirectives === 1 ? 'directive' : 'directives'}. None fit, and none are petitioned for it.
            </p>
          )}
        </li>
        <li data-outcome={signal.outcome}>
          <div className="al-step-head">
            <strong>{OUTCOME_LABEL[signal.outcome]}</strong>
          </div>
          <p>
            {hidden && 'It stopped here. No breach was opened and nobody was told.'}
            {signal.outcome === 'folded' && (
              <>
                Added to <span className="mn-mono">{signal.breachId}</span>, which was already open. Nobody was hailed again.
              </>
            )}
            {signal.outcome === 'hailed' && (
              <>
                Opened <span className="mn-mono">{signal.breachId}</span> for {crew.name}. The watch officer was hailed.
              </>
            )}
          </p>
        </li>
      </ol>
    </section>
  );
}

/** About how long each step's sentence is, in runs of words, so it wraps where the pane is narrow. */
const STEPS: { title: string; words: number[] }[] = [
  { title: 'Received', words: [92, 68, 146] },
  { title: 'Directives checked', words: [100, 104, 94, 150] },
  { title: OUTCOME_LABEL.hailed, words: [114, 118, 82, 88] },
];

/** The signal while it's on its way. With nothing picked it will be the latest to reach an officer,
 *  so the heading and the three steps are known; what it was and what was said of it are shapes. The
 *  steps' own dots and line aren't drawn, so it can't be read as a signal that got this far. */
export function SignalTraceSkeleton() {
  return (
    <section className="al-trace" data-skeleton aria-hidden>
      <h2>
        Latest to reach an officer
        <span className="mn-mono mn-subtle">
          <Word w={72} />
        </span>
      </h2>
      <div className="al-trace-head">
        <i className="mn-skel" data-shape="pill" />
        <div>
          <div className="al-trace-title">
            <Word w={307} />
          </div>
          <div className="al-trace-sub">
            <Word w={279} />
          </div>
        </div>
      </div>
      <ol className="al-steps">
        {STEPS.map(({ title, words }, i) => (
          <li key={title}>
            <i className="mn-skel" data-shape="pill" />
            <div className="al-step-head">
              <strong>{title}</strong>
              {i === 0 && (
                <time className="mn-mono mn-subtle">
                  <Word w={57.6} />
                </time>
              )}
            </div>
            <p>
              {words.map((w, n) => (
                <Fragment key={n}>
                  <Word w={w} />{' '}
                </Fragment>
              ))}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
