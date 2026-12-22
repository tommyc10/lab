/* A directive on its way: DirectiveDetail's three layouts, with a shape for each thing only the directive
 * knows. The sections every directive has keep their headings and labels, which are the same whichever
 * lands.
 *
 * What a directive holds varies, so the shapes take the usual size: a petition by the fleet computer
 * (the newest directives are, and the page opens on the newest), with three conditions and nine
 * breaches. What only some directives have is left out: a window, a not-chatter note, a warning. */

import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import type { PaneMode } from '../../hooks/usePaneMode';
import { BreachBrowserSkeleton } from '../Breaches/BreachBrowser';
import { BreachListSkeleton } from '../Breaches/BreachList';
import { FlagButton } from './ChatterNote';
// Its boxes are the real sections' own.
import './AlsoInCrew.css';
import './DecisionCard.css';
import './DirectiveDetail.css';
import './Evidence.css';
import './History.css';
import './ImpactCard.css';
import './Petitioner.css';
import './Stats.css';
import '../common/WeeklyBars.css';

/** Several words in a row, so they wrap as the sentence they stand for would. */
const Words = ({ w }: { w: number[] }) =>
  w.map((width, i) => (
    <span key={i}>
      <Word w={width} />{' '}
    </span>
  ));

/** A round shape: a dot or an avatar. */
const Disc = ({ size }: { size: number }) => <span className="mn-skel" data-shape="pill" style={{ width: size, height: size }} />;

/** A button to come. Which ones a directive gets depends on its status. */
const ButtonShape = ({ w }: { /** Left out, it shares its row equally. */ w?: number }) => (
  <span className="mn-skel" style={{ height: 34, borderRadius: 9, ...(w ? { width: w } : { flex: 1 }) }} />
);

export function DirectiveSkeleton({
  id,
  mode,
  toolbar,
}: {
  /** The directive the address names, if it names one: all that's known of it. */
  id: string | null;
  mode: PaneMode;
  toolbar: ReactNode;
}) {
  const wide = mode !== 'narrow';

  const header = (
    <>
      <div className="mn-detail-top">
        {toolbar}
        <span className="mn-mono mn-subtle">{id ?? <Word w={58} />}</span>
        <span className="mn-skel" data-shape="pill" style={{ width: 89, height: 24 }} />
        <FlagButton />
      </div>
      <h2 className="mn-title" aria-hidden>
        <Words w={[225, 125, 160]} />
      </h2>
      <div className="mn-scope" aria-hidden>
        <ShieldCheck size={14} />
        Scoped to{' '}
        <strong>
          <Word w={86} />
        </strong>
        <span className="mn-subtle">
          <Word w={70} />
        </span>
        <span className="mn-sep" />
        <span>
          <Word w={107} />
        </span>
      </div>
    </>
  );

  const evidence = (
    <>
      <StatsShape />
      <EvidenceShape />
      <section className="mn-sec" aria-hidden>
        <h3>
          Matched breaches per week{' '}
          <span className="mn-subtle">
            <Word w={44} />
          </span>
        </h3>
        <div className="wb">
          {/* One panel, not bars: a drawn bar would read as a count. */}
          <div className="wb-plot" style={{ height: mode === 'ultra' ? 120 : 72 }}>
            <span className="mn-skel" data-shape="card" style={{ width: '100%', height: '100%' }} />
          </div>
          <div className="wb-axis">
            <span>
              <Word w={30} />
            </span>
            <span>This week</span>
          </div>
        </div>
      </section>
    </>
  );

  const breaches =
    mode === 'ultra' ? (
      <section className="mn-sec" aria-hidden>
        <h3>
          Matched breaches{' '}
          <span className="mn-subtle">
            <Word w={20} />
          </span>
        </h3>
        <BreachBrowserSkeleton pageSize={15} />
      </section>
    ) : (
      <section className="mn-sec" aria-hidden>
        <h3>
          Related breaches
          <span className="mn-link">
            <Word w={60} />
          </span>
        </h3>
        <BreachListSkeleton rows={9} wide={wide} />
      </section>
    );

  const says = (
    <span className="mn-sr" role="status">
      {id ? `Fetching ${id} and the other directives…` : 'Fetching the directives…'}
    </span>
  );

  if (!wide) {
    return (
      <div className="mn-detail-inner" aria-busy>
        {says}
        <div className="mn-detail-scroll" data-floating>
          {header}
          {evidence}
          {breaches}
          <HistoryShape />
        </div>
        <div className="mn-actionbar" aria-hidden>
          <span className="mn-subtle mn-actionbar-note">Every change needs a written reason</span>
          <ButtonShape w={104} />
          <ButtonShape w={81} />
        </div>
      </div>
    );
  }

  return (
    <div className="mn-detail-inner" aria-busy>
      {says}
      <div className="mn-detail-scroll">
        <div className="mn-wide" data-mode={mode}>
          <header className="mn-wide-head">{header}</header>
          {mode === 'ultra' ? (
            <>
              <div className="mn-col">{evidence}</div>
              <div className="mn-col">{breaches}</div>
            </>
          ) : (
            <div className="mn-col">
              {evidence}
              {breaches}
            </div>
          )}
          <aside className="mn-rail" aria-hidden>
            <div className="mn-rail-card">
              <DecisionShape />
            </div>
            <ImpactShape />
            <HistoryShape />
            <AlsoInShape />
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Stats: the cards and their labels, with the numbers, the meters and the window to come. */
const StatsShape = () => (
  <div className="mn-stats" aria-hidden>
    {(['Confidence', 'Purity'] as const).map((label) => (
      <div key={label} className="mn-stat">
        <div className="mn-stat-label">{label}</div>
        <div className="mn-stat-value">
          <Word w={49} />
        </div>
        <span className="mn-skel" style={{ height: 4, marginTop: 10 }} />
      </div>
    ))}
    <div className="mn-stat">
      <div className="mn-stat-label">Breaches</div>
      <div className="mn-stat-value">
        <Word w={34} />
      </div>
      <div className="mn-stat-foot">
        <span className="mn-subtle">
          <Words w={[34, 14, 26]} />
        </span>
      </div>
    </div>
    <div className="mn-stat">
      <div className="mn-stat-label">Referred</div>
      <div className="mn-stat-value">
        <Word w={17} />
      </div>
      <div className="mn-stat-foot">
        <span className="mn-subtle">real breaches matched</span>
      </div>
    </div>
  </div>
);

/** Evidence: the summary's two lines, the conditions (every directive ends in its crew), the key facts. */
const EvidenceShape = () => (
  <section className="mn-sec" aria-hidden>
    <h3>Evidence</h3>
    <p className="mn-p">
      <Words w={[250, 115, 125, 105, 200]} />
    </p>
    <div className="mn-code">
      {[250, 190, 220].map((width, i) => (
        <div key={i}>
          <span className="mn-code-kw">{i === 0 ? 'where' : '  and'}</span> <Word w={width} />
        </div>
      ))}
      <div>
        <span className="mn-code-kw">  and</span> crew <span className="mn-code-op">=</span> <Word w={217} />
      </div>
    </div>
    <dl className="mn-kv">
      <div>
        <dt>Median clear</dt>
        <dd>
          <Word w={44} />
        </dd>
      </div>
      <div>
        <dt>Recurrence</dt>
        <dd>
          <Words w={[36, 61]} />
        </dd>
      </div>
      <div>
        <dt>Created</dt>
        <dd>
          <Word w={45} />
        </dd>
      </div>
    </dl>
  </section>
);

/** The decision card: who petitioned it, what it does, and its buttons. */
const DecisionShape = () => (
  <div className="mn-decide">
    <div className="mn-petitioner">
      <Disc size={32} />
      <div className="mn-petitioner-text">
        <div className="mn-petitioner-name">
          <Word w={104} />
        </div>
        <div className="mn-subtle">
          <Word w={188} />
        </div>
      </div>
    </div>
    <div className="mn-decide-title">Decision</div>
    <p>
      <Words w={[200, 130, 120]} />
    </p>
    <div className="mn-decide-actions">
      <ButtonShape />
      <ButtonShape />
    </div>
    <p className="mn-decide-foot">Every change needs a written reason.</p>
  </div>
);

const ImpactShape = () => (
  <section className="mn-sec">
    <h3>
      <span>
        <Word w={86} />
      </span>
      <span className="mn-subtle">
        <Word w={81} />
      </span>
    </h3>
    <div className="mn-backtest mn-impact">
      {['breaches hidden', 'referred', 'time saved'].map((label) => (
        <div key={label}>
          <b>
            <Word w={24} />
          </b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  </section>
);

/** One entry, the petition: what every history starts with. */
const HistoryShape = () => (
  <section className="mn-sec" aria-hidden>
    <h3>History</h3>
    <ol className="mn-timeline" data-skeleton>
      <li>
        <div className="mn-tl-head">
          <strong>
            <Word w={104} />
          </strong>
          <span className="mn-tl-action">
            <Word w={60} />
          </span>
          <span className="mn-subtle mn-tl-time">
            <Word w={38} />
          </span>
        </div>
        <p>
          <Words w={[200, 130, 100]} />
        </p>
      </li>
    </ol>
  </section>
);

const AlsoInShape = () => (
  <section className="mn-sec">
    <h3>
      <span>
        Also in <Word w={86} />
      </span>
      <span className="mn-subtle">
        <Word w={7} />
      </span>
    </h3>
    <div className="mn-siblings">
      {[0, 1].map((i) => (
        <div key={i} className="mn-sibling">
          <Disc size={6} />
          <span className="mn-truncate">
            <Word w={spread(i, 230, 290)} />
          </span>
          <span className="mn-row-conf">
            <span>
              <Word w={26} />
            </span>
          </span>
        </div>
      ))}
    </div>
  </section>
);
