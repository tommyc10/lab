/* A directive on its way: DirectiveDetail's three layouts, with a shape for each thing only the directive
 * knows. The sections every directive has keep their headings and labels, which are the same whichever
 * lands.
 *
 * What a directive holds varies, so what the pane draws is data (`Drawn`): OPENS_ON for the directive the
 * page opens on by itself, USUAL for any other. Both are petitions by the fleet computer, as the newest
 * directives are. */

import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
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

/** What the pane draws of a directive. Every number is a width in px, but for the breaches. */
interface Drawn {
  title: number[];
  /** Its crew's name, under the title. */
  crew: number;
  /** The evidence summary, in pieces that wrap where its own words do. */
  summary: number[];
  /** One line of the evidence each, before the crew every directive ends in. */
  conditions: number[];
  medianClear: number[];
  recurrence: number[];
  created: number[];
  /** Under the confidence it takes to enforce: a chip in the stats, and a line in the decision card. */
  low: boolean;
  /** How many breaches the first page of the full list holds. */
  breaches: number;
  /** The reason in its one history entry, the petition. */
  reason: number[];
  /** The other directives in its crew. */
  siblings: number[];
}

/** The newest directive, which the page opens on when nothing else is asked for. */
export const OPENS_ON: Drawn = {
  title: [130, 131, 116, 109],
  crew: 80,
  summary: [240, 258, 99, 144, 95],
  conditions: [278, 158],
  medianClear: [38],
  recurrence: [34, 64],
  created: [16, 28],
  low: true,
  breaches: 11,
  reason: [211, 140],
  siblings: [298, 272],
};

/** A directive like most of them. */
export const USUAL: Drawn = {
  title: [225, 125, 160],
  crew: 86,
  summary: [250, 115, 125, 105, 200],
  conditions: [250, 190, 220],
  medianClear: [44],
  recurrence: [36, 61],
  created: [45],
  low: false,
  breaches: 15,
  reason: [200, 130, 100],
  siblings: [260, 235],
};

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
  drawn,
  mode,
  toolbar,
}: {
  /** The directive the address names, if it names one: all that's known of it. */
  id: string | null;
  drawn: Drawn;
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
        <Words w={drawn.title} />
      </h2>
      <div className="mn-scope" aria-hidden>
        <ShieldCheck size={14} />
        Scoped to{' '}
        <strong>
          <Word w={drawn.crew} />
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
      <StatsShape drawn={drawn} />
      <EvidenceShape drawn={drawn} />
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
        <BreachBrowserSkeleton pageSize={15} rows={drawn.breaches} />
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
          <HistoryShape drawn={drawn} />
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
              <DecisionShape drawn={drawn} />
            </div>
            <ImpactShape />
            <HistoryShape drawn={drawn} />
            <AlsoInShape drawn={drawn} />
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Stats: the cards and their labels, with the numbers, the meters and the window to come. */
const StatsShape = ({ drawn }: { drawn: Drawn }) => (
  <div className="mn-stats" aria-hidden>
    {(['Confidence', 'Purity'] as const).map((label) => (
      <div key={label} className="mn-stat">
        <div className="mn-stat-label">{label}</div>
        <div className="mn-stat-value">
          <Word w={49} />
        </div>
        <span className="mn-skel" style={{ height: 4, marginTop: 10 }} />
        {drawn.low && label === 'Confidence' && (
          <div className="mn-stat-foot">
            <span className="mn-skel" data-shape="pill" style={{ width: 72, height: 20 }} />
          </div>
        )}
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
const EvidenceShape = ({ drawn }: { drawn: Drawn }) => (
  <section className="mn-sec" aria-hidden>
    <h3>Evidence</h3>
    <p className="mn-p">
      <Words w={drawn.summary} />
    </p>
    <div className="mn-code">
      {drawn.conditions.map((width, i) => (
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
          <Words w={drawn.medianClear} />
        </dd>
      </div>
      <div>
        <dt>Recurrence</dt>
        <dd>
          <Words w={drawn.recurrence} />
        </dd>
      </div>
      <div>
        <dt>Created</dt>
        <dd>
          <Words w={drawn.created} />
        </dd>
      </div>
    </dl>
  </section>
);

/** The decision card: who petitioned it, what it does, and its buttons. */
const DecisionShape = ({ drawn }: { drawn: Drawn }) => (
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
    {drawn.low && (
      <p>
        <Word w={329} />
      </p>
    )}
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
const HistoryShape = ({ drawn }: { drawn: Drawn }) => (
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
          <Words w={drawn.reason} />
        </p>
      </li>
    </ol>
  </section>
);

const AlsoInShape = ({ drawn }: { drawn: Drawn }) => (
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
      {drawn.siblings.map((width, i) => (
        <div key={i} className="mn-sibling">
          <Disc size={6} />
          <span className="mn-truncate">
            <Word w={width} />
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
