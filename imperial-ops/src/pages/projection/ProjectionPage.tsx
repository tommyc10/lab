/* The projection: what the next few weeks should hold, on one screen. This file owns the page's
 * state and wires the pieces together:
 *
 *   Sidebar          navigation (shared with the other pages)
 *   TopBar           the page's name, and its scope: system, lookback and horizon
 *   the grid         what to expect in a sentence, dispatches a week with the projection and its
 *                    range, where they should land, then the predictions, the days or the causes
 *   AnalysisPalette  on top when opened
 *
 * It's built from the debrief (src/pages/debrief): the same dispatches, and the patterns the
 * debrief finds, projected forward as predictions with the same evidence. A pattern
 * there can link here, ringing its prediction.
 *
 * Until its data is here (useFetched) the page shows everything the scope already says, with a
 * shape for the rest: each panel's own skeleton, beside its component. The scope works meanwhile,
 * and whichever is picked when the data lands is the one that shows.
 *
 * Scope lives in the address (#/projection/holonet/26/8) and is shared with the debrief for the
 * session. Every figure is read from model/projection.ts. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Word } from '../../components/Skeleton';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { num, pct } from '../../lib/format';
import { navigate } from '../../lib/route';
import { startsNarrow } from '../../lib/window';
import { AnalysisPalette } from '../debrief/components/Palette/AnalysisPalette';
import { Panel } from '../debrief/components/Panel/Panel';
import { TopBar } from '../debrief/components/TopBar/TopBar';
import { DISPATCHES, systemName } from '../debrief/data/mockData';
import { useEntrance } from '../debrief/hooks/useEntrance';
import { snapNextChange } from '../debrief/hooks/useTween';
import { asPattern, useScope } from '../debrief/hooks/useScope';
import { DEFAULT_HORIZON, DEFAULT_LOOKBACK, change } from '../debrief/model/labels';
import { CauseOutlook, CauseOutlookSkeleton, CauseOutlookTable } from './components/charts/CauseOutlook';
import { ProjectionChart, ProjectionChartSkeleton, ProjectionLegend, ProjectionTable } from './components/charts/ProjectionChart';
import { PredictionList, PredictionListSkeleton } from './components/PredictionList/PredictionList';
import { RiskCalendar, RiskCalendarSkeleton } from './components/RiskCalendar/RiskCalendar';
import { SystemRisk, SystemRiskSkeleton, SystemRiskTable } from './components/SystemRisk/SystemRisk';
import { projection as runProjection } from './model/projection';
import type { Projection } from './model/types';
import '../debrief/components/charts/charts.css';
import './components/charts/charts.css';
import '../debrief/layout.css';

/** What to expect, and how far to trust it, in two sentences. */
function Lead({ fc }: { fc: Projection }) {
  const { systemId, horizon } = fc.scope;
  const t = fc.totals;
  const moved = change(t.expected, t.previous);
  return (
    <p className="ol-lead" data-area="lead">
      Expect about {num(t.expected)} dispatches {systemId === 'all' ? 'across every system' : `for ${systemName(systemId)}`} in the next {horizon} weeks
      {moved !== null && `, ${pct(Math.abs(moved))} ${moved >= 0 ? 'more' : 'fewer'} than the last ${horizon}`}. The projection has been {pct(fc.accuracy)} accurate a week ahead.
    </p>
  );
}

/** How long the sentence is on one line, in px. */
const LEAD = 900;

/** The sentence on its way: a shape for each line it will wrap to at this width. The last is as long as
 *  what's left over; past that they have no width, and take no line. */
function LeadSkeleton() {
  return (
    <p className="ol-lead" data-area="lead" aria-hidden>
      {[0, 1, 2, 3, 4].map((line) => (
        <Word key={line} w={`clamp(0px, ${LEAD}px - ${line} * 97.5%, 97.5%)`} />
      ))}
    </p>
  );
}

/** While waiting, a panel's table switch keeps its place but has no table to show. */
const NO_TABLE = <></>;

type Ahead = 'predictions' | 'days' | 'causes';
const AHEAD: Record<Ahead, string> = { predictions: 'Predictions', days: 'Days ahead', causes: 'Causes' };

const AheadTabs = ({ value, onChange }: { value: Ahead; onChange: (v: Ahead) => void }) => (
  <div className="mn-tabs ol-ahead-tabs" role="radiogroup" aria-label="What’s ahead">
    {(Object.keys(AHEAD) as Ahead[]).map((a) => (
      <button key={a} role="radio" aria-checked={value === a} className="mn-tab" data-active={value === a || undefined} onClick={() => onChange(a)}>
        {AHEAD[a]}
      </button>
    ))}
  </div>
);

/** A pattern's prediction id: PAT-04 → PRD-04. */
const predictionOf = (patternId: string) => `PRD-${patternId.slice(4)}`;

export function ProjectionPage({
  systemId: systemFromAddress,
  weeks: weeksFromAddress,
  horizon: horizonFromAddress,
  focus,
}: {
  systemId?: string;
  weeks?: string;
  horizon?: string;
  focus?: string;
}) {
  const [{ systemId, weeks, horizon }, setScope] = useScope({ systemId: systemFromAddress, weeks: weeksFromAddress, horizon: horizonFromAddress });
  const arrivedOn = asPattern(focus);
  const [lit, setLit] = useState<string | null>(arrivedOn && predictionOf(arrivedOn));
  const [ahead, setAhead] = useState<Ahead>('predictions');
  const [flash, setFlash] = useState<string | null>(arrivedOn);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(startsNarrow);
  const [theme, toggleTheme] = useTheme();
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);

  const ready = useFetched('projection');
  /** Null until it's here. */
  const fc = useMemo(() => (ready ? runProjection(DISPATCHES, { systemId, weeks, horizon }) : null), [ready, systemId, weeks, horizon]);

  // Arriving from a pattern, the reader is mid-task: no story, just the page and its ring.
  const motion = useEntrance(!arrivedOn);
  // Opened before its data, the story comes in two halves: the cards rise now, and what's in them
  // draws itself when it lands (see "waiting, then landing" in components/charts/charts.css).
  const [waited] = useState(!ready);
  const [toDraw, setToDraw] = useState(waited && motion === 'story');
  useEffect(() => {
    if (!ready || !toDraw) return;
    // The last mark lands at 1320ms.
    const t = setTimeout(() => setToDraw(false), 1400);
    return () => clearTimeout(t);
  }, [ready, toDraw]);

  // Keep the address in step, without adding a Back step for every change. Until the data lands it
  // stays as it was opened, so a pattern it names is still there to reload.
  useEffect(() => {
    if (!ready) return;
    const scoped = systemId !== 'all' || weeks !== DEFAULT_LOOKBACK || horizon !== DEFAULT_HORIZON;
    navigate(`#/projection${scoped ? `/${systemId}/${weeks}/${horizon}` : ''}`, true);
  }, [ready, systemId, weeks, horizon]);

  // A flashed card is scrolled into its list as it lands, and the flash lets go once it has played.
  useLayoutEffect(() => {
    if (!ready || !flash) return;
    const card = listRef.current?.querySelector<HTMLElement>(`[data-pattern="${flash}"]`);
    if (card) card.parentElement!.scrollTop = card.offsetTop - card.parentElement!.offsetTop - 4;
    const t = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(t);
  }, [ready, flash]);

  /** Change the scope. Every panel stays where it is and its figures morph to the new ones. */
  const rescope = (patch: Parameters<typeof setScope>[0]) => setScope(patch);

  const step = (by: number) => {
    if (!fc) return;
    setAhead('predictions');
    const ids = fc.predictions.map((p) => p.id);
    const at = lit ? ids.indexOf(lit) : by > 0 ? -1 : ids.length;
    const next = ids[Math.max(0, Math.min(ids.length - 1, at + by))] ?? null;
    setLit(next);
    if (next) listRef.current?.querySelector<HTMLElement>(`[data-pattern="PAT-${next.slice(4)}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((open) => !open),
    keys: {
      j: () => step(1),
      ArrowDown: () => step(1),
      k: () => step(-1),
      ArrowUp: () => step(-1),
      Escape: () => ready && setLit(null),
      '[': () => setHideSide((hidden) => !hidden),
    },
  });

  return (
    <div className="mn ol" ref={rootRef} data-hide-side={hideSide || undefined}>
      <Sidebar hidden={hideSide} page="projection" onOpenPalette={() => setPaletteOpen(true)} theme={theme} onToggleTheme={toggleTheme} />

      <section className="mn-detail ol-pane">
        <TopBar
          systemId={systemId}
          onSystem={(id) => rescope({ systemId: id })}
          weeks={weeks}
          onWeeks={(w) => rescope({ weeks: w })}
          horizon={horizon}
          onHorizon={(h) => rescope({ horizon: h })}
          hideSide={hideSide}
          onToggleSide={() => setHideSide((hidden) => !hidden)}
        />

        {!ready && (
          <span className="mn-sr" role="status">
            Fetching the projection…
          </span>
        )}
        <div className="ol-scroll">
          <div
            className="ol-grid"
            data-view="projection"
            data-animate={(waited ? motion && 'rise' : motion) ?? undefined}
            data-draw={(ready && toDraw) || undefined}
            aria-busy={!ready}
            // Nothing in the cards does anything yet, their table switches included.
            onClickCapture={ready ? undefined : (e) => e.stopPropagation()}
          >
            {fc ? <Lead fc={fc} /> : <LeadSkeleton />}

            <Panel area="outlook" index={5} title="Dispatches a week" actions={<ProjectionLegend />} table={fc ? <ProjectionTable history={fc.history} ahead={fc.ahead} /> : NO_TABLE}>
              {fc ? <ProjectionChart history={fc.history} ahead={fc.ahead} /> : <ProjectionChartSkeleton weeks={weeks} horizon={horizon} />}
            </Panel>

            <Panel area="systems" index={6} title="Where they’ll land" table={fc ? <SystemRiskTable systems={fc.systems} /> : NO_TABLE}>
              {fc ? <SystemRisk systems={fc.systems} scoped={systemId} onScope={(id) => rescope({ systemId: id })} /> : <SystemRiskSkeleton />}
            </Panel>

            {/* What's due, the days it falls on, and why: one at a time. */}
            <Panel key={ahead} area="ahead" index={7} title={AHEAD[ahead]} tabs={<AheadTabs value={ahead} onChange={setAhead} />} table={ahead === 'causes' ? fc ? <CauseOutlookTable causes={fc.causes} horizon={horizon} /> : NO_TABLE : undefined}>
              {ahead === 'predictions' ? (
                fc ? (
                  <PredictionList ref={listRef} predictions={fc.predictions} flashId={flash} lit={lit} onLight={setLit} />
                ) : (
                  // One system rarely has more than one pattern of its own.
                  <PredictionListSkeleton count={systemId === 'all' ? 6 : 1} />
                )
              ) : ahead === 'days' ? (
                fc ? <RiskCalendar days={fc.days} predictions={fc.predictions} lit={lit} onLight={setLit} /> : <RiskCalendarSkeleton horizon={horizon} />
              ) : fc ? (
                <CauseOutlook causes={fc.causes} />
              ) : (
                <CauseOutlookSkeleton />
              )}
            </Panel>
          </div>
        </div>
      </section>

      <AnalysisPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        page="projection"
        onSystem={(id) => {
          snapNextChange();
          rescope({ systemId: id });
        }}
        onWeeks={(w) => {
          snapNextChange();
          rescope({ weeks: w });
        }}
        onHorizon={(h) => {
          snapNextChange();
          rescope({ horizon: h });
        }}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    </div>
  );
}
