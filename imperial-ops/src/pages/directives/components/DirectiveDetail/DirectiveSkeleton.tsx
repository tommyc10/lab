/* A directive on its way: DirectiveDetail's three layouts, with a shape for each thing only the directive
 * knows. The sections every directive has keep their headings and labels, which are the same whichever
 * lands.
 *
 * What a directive holds varies, so what the pane draws is data (`Drawn`): OPENS_ON for the directive the
 * page opens on by itself, USUAL for any other. Both are petitions by the fleet computer, as the newest
 * directives are. */

import type { ReactNode } from 'react';
import { Word, Words } from '../../../../components/Skeleton';
import type { PaneMode } from '../../hooks/usePaneMode';
import { BreachBrowserSkeleton } from '../Breaches/BreachBrowser';
import { RelatedBreachesSkeleton } from '../Breaches/RelatedBreaches';
import { FlagButton } from './ChatterNote';
// Its boxes are the real sections' own.
import './DecisionCard.css';
import './DirectiveDetail.css';
import './Evidence.css';
import './History.css';
import '../../../../components/Stats/Stats.css';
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
  /** How many breaches the first page of the full list holds. */
  breaches: number;
  /** The reason in its one history entry, the petition. */
  reason: number[];
}

/** The newest directive, which the page opens on when nothing else is asked for. */
export const OPENS_ON: Drawn = {
  title: [130, 131, 116, 109],
  crew: 80,
  summary: [240, 258, 99, 144, 95],
  conditions: [278, 158],
  breaches: 11,
  reason: [211, 140],
};

/** A directive like most of them. */
export const USUAL: Drawn = {
  title: [225, 125, 160],
  crew: 86,
  summary: [250, 115, 125, 105, 200],
  conditions: [250, 190, 220],
  breaches: 15,
  reason: [200, 130, 100],
};

/** A button to come. Which ones a directive gets depends on its status. */
const ButtonShape = ({ w }: { /** Left out, it shares its row equally. */ w?: number }) => (
  <span className="mn-skel" style={{ height: 34, borderRadius: 10, ...(w ? { width: w } : { flex: 1 }) }} />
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
        <Words widths={drawn.title} />
      </h2>
      <div className="mn-scope" aria-hidden>
        <Word w={drawn.crew} /> · <Word w={104} />
      </div>
    </>
  );

  const evidence = (
    <>
      <StatsShape />
      <EvidenceShape drawn={drawn} />
      <section className="mn-sec" aria-hidden>
        <h3>Matched breaches per week</h3>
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
        <RelatedBreachesSkeleton wide={wide} />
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
          <ButtonShape w={83} />
          <ButtonShape w={61} />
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
            <HistoryShape drawn={drawn} />
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Stats: the labels, with the numbers to come. */
const StatsShape = () => (
  <dl className="mn-stats" aria-hidden>
    {(
      [
        ['Confidence', 38],
        ['Purity', 38],
        ['Matched', 24],
        ['Real breaches', 12],
      ] as const
    ).map(([label, w]) => (
      <div key={label} className="mn-stat">
        <dt>{label}</dt>
        <dd className="mn-stat-value">
          <Word w={w} />
        </dd>
      </div>
    ))}
  </dl>
);

/** Evidence: the summary's two lines, the conditions (every directive ends in its crew). */
const EvidenceShape = ({ drawn }: { drawn: Drawn }) => (
  <section className="mn-sec" aria-hidden>
    <h3>Evidence</h3>
    <p className="mn-p">
      <Words widths={drawn.summary} />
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
  </section>
);

/** The decision card: what it would hide, and its buttons. */
const DecisionShape = () => (
  <div className="mn-decide">
    <p>
      <Words widths={[180, 130]} />
    </p>
    <div className="mn-decide-actions">
      <ButtonShape />
      <ButtonShape />
    </div>
  </div>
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
          <Words widths={drawn.reason} />
        </p>
      </li>
    </ol>
  </section>
);
