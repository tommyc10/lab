/* Chapter five: how to read this, drawn rather than written. On the left, the path every
 * dispatch closed by hand takes, as a staircase: the questions in the order the replay asks
 * them, this run's own figures peeling off at each one. On the right, the five directives of
 * reading, a line each. */

import type { CSSProperties, ReactNode } from 'react';
import { CircleDashed, Hand, History, Layers, Split } from 'lucide-react';
import { num } from '../../../../lib/format';
import { PATH, methodSteps } from '../../model/chapters';
import type { Expect } from '../../model/expect';
import type { Focus } from '../../model/narrow';
import { GROUP_OF, type Replay, type Verdict, type VerdictGroup } from '../../model/replay';
import { GROUP, VERDICT_SHORT, VERDICT_TONE } from '../../model/words';
import { Like } from '../Shapes';

const DIRECTIVES: { icon: ReactNode; title: string; line: string }[] = [
  { icon: <Split size={15} />, title: 'One verdict each', line: 'Every dispatch lands in one place, so the verdicts add up to the total.' },
  { icon: <Hand size={15} />, title: 'Closed isn’t chatter', line: 'Someone closed it, that’s all. Only those closed by hand are judged.' },
  { icon: <CircleDashed size={15} />, title: 'Unknown isn’t a miss', line: 'Missing data is set aside, never counted as unexplained.' },
  { icon: <Layers size={15} />, title: 'Sources overlap', line: 'A dispatch two sources catch counts on both, and once in the verdict.' },
  { icon: <History size={15} />, title: 'Not a projection', line: 'Today’s logic over the past. Nothing here was really silenced.' },
];

/** What leaving the path at this step means. */
const leaving = (i: number, group: VerdictGroup) => (i === PATH.length - 1 ? 'Nothing explains it' : i < 2 ? 'Yes: explained' : group === 'unknown' ? 'No: unknown' : 'Yes: not explained');

const Heading = ({ basis }: { basis: string }) => (
  <h3 className="ol-ch-h">
    The path every dispatch takes <span>{basis}</span>
  </h3>
);

/** Where every dispatch starts. The figures are figures, or shapes until they land. */
const Start = ({ total, hand, others }: Record<'total' | 'hand' | 'others', ReactNode>) => (
  <div className="ol-path-start">
    <b className="ol-fade">{total}</b> read
    <span className="ol-path-arrow" aria-hidden />
    <b className="ol-fade">{hand}</b> closed by hand get a verdict
    <small>{others} others don’t: closed automatically, cancelled, open or merged</small>
  </div>
);

export function Method({ r, focus, onFocus, basis }: { r: Replay; focus: Focus | null; onFocus: (f: Focus | null) => void; basis: string }) {
  const hand = Math.max(1, r.population.closedByHand);
  const steps = methodSteps(r);
  const pickV = (v: Verdict) => onFocus(focus?.kind === 'verdict' && focus.verdict === v ? null : { kind: 'verdict', verdict: v });

  return (
    <div className="ol-ch ol-method">
      <section className="ol-path" aria-label="The path every dispatch takes">
        <Heading basis={basis} />
        <Start total={num(r.population.total)} hand={num(r.population.closedByHand)} others={num(r.population.total - r.population.closedByHand)} />
        <ol className="ol-steps">
          {steps.map((s, i) => (
            <li key={s.ask} className="ol-step" data-group={s.group} data-last={i === steps.length - 1 || undefined} style={{ '--i': i + 1 } as CSSProperties}>
              <span className="ol-step-n">{i + 1}</span>
              <span className="ol-step-ask">{s.ask}</span>
              <span className="ol-step-bar" aria-hidden>
                <span className="ol-step-left ol-fade" style={{ transform: `scaleX(${s.before / hand})` }}>
                  <i data-group={s.group} style={{ transform: `scaleX(${s.before ? s.count / s.before : 0})` }} />
                </span>
              </span>
              <span className="ol-step-exit">
                <span className="ol-step-group" data-group={s.group}>
                  {leaving(i, s.group)}
                </span>
                {s.exits.map((v) => {
                  const on = focus?.kind === 'verdict' && focus.verdict === v;
                  return (
                    <button key={v} className="ol-step-chip" data-picked={on || undefined} aria-pressed={on} onClick={() => pickV(v)} title={`${GROUP[s.group]}: show these dispatches`}>
                      <i className="ol-swatch" data-tone={VERDICT_TONE[v]} />
                      {s.exits.length > 1 && VERDICT_SHORT[v]}
                      <b className="ol-fade">{num(r.verdicts[v])}</b>
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Reading />
    </div>
  );
}

const Reading = () => (
  <section className="ol-directives" aria-label="Five directives for reading">
    <h3 className="ol-ch-h">Five directives for reading</h3>
    <ul>
      {DIRECTIVES.map((x) => (
        <li key={x.title} className="ol-directive-card">
          <span className="ol-directive-icon" aria-hidden>
            {x.icon}
          </span>
          <b>{x.title}</b>
          <span>{x.line}</span>
        </li>
      ))}
    </ul>
  </section>
);

/** The questions and how to read them never change, so only this run's own figures are to come. */
export function MethodSkeleton({ expect: { digits }, basis }: { expect: Expect; basis: string }) {
  return (
    <div className="ol-ch ol-method" inert>
      <section className="ol-path">
        <Heading basis={basis} />
        <Start total={<Like>{digits('total')}</Like>} hand={<Like>{digits('closedByHand')}</Like>} others={<Like>{digits('closedByHand')}</Like>} />
        <ol className="ol-steps">
          {PATH.map((s, i) => (
            <li key={s.ask} className="ol-step" data-last={i === PATH.length - 1 || undefined}>
              <span className="ol-step-n">{i + 1}</span>
              <span className="ol-step-ask">{s.ask}</span>
              <span className="mn-skel ol-step-bar" />
              <span className="ol-step-exit">
                <span className="ol-step-group">{leaving(i, GROUP_OF[s.exits[0]])}</span>
                {s.exits.map((v) => (
                  <span key={v} className="ol-step-chip">
                    <i className="mn-skel ol-swatch" />
                    {s.exits.length > 1 && VERDICT_SHORT[v]}
                    <b>
                      <Like>{digits(v)}</Like>
                    </b>
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <Reading />
    </div>
  );
}
