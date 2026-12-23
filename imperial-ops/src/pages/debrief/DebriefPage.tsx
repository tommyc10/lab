/* The debrief: today's logic, replayed over dispatches that already happened. It shows which
 * past dispatches the system's active directives and sanctioned refits would explain, and where
 * the gaps worth tuning are. It is retrospective, never a projection.
 *
 *   Sidebar          navigation (shared with the other pages)
 *   ReplayBar        the page's name, its two views, and the view's scope
 *   Current replay   today's directives (live from the Directives page's store) and refits, over a
 *                    system and a lookback
 *   Historical extract  a past run, kept as it was: its aggregate, and its diagnostics
 *   Trace            one dispatch's replay, in a drawer
 *
 * The address says which view and scope: #/debrief/holonet/26 for a replay (the same shape
 * the Systems page links to), #/debrief/extract/EXT-0031/diagnostics for an extract. Every
 * figure comes from model/replay.ts. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Eye, FileArchive, Hand, History, Stethoscope } from 'lucide-react';
import { Command } from 'cmdk';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { num } from '../../lib/format';
import { navigate } from '../../lib/route';
import { useDirectivesStore } from '../directives/hooks/useDirectivesStore';
import { AnalysisPalette } from './components/Palette/AnalysisPalette';
import { Diagnostics, DiagnosticsSkeleton } from './components/Replay/Diagnostics';
import { ReplayBar, snapNextThumb, type ExtractView, type Mode } from './components/Replay/ReplayBar';
import { Report } from './components/Replay/Report';
import { Fig, RunHead } from './components/Replay/RunHead';
import { PAGE, Dispatches, type Chip } from './components/Replay/Dispatches';
import { Trace } from './components/Replay/Trace';
import { systemName } from './data/mockData';
import { EXTRACTS, extractById, directivesFrom, source } from './data/replayData';
import { useEntrance } from './hooks/useEntrance';
import { useRun, type Kept } from './hooks/useRun';
import { useScope } from './hooks/useScope';
import { snapNextChange } from './hooks/useTween';
import { expectRun } from './model/expect';
import { extractSource, runExtract, type Diagnostics as D, type ExtractReport } from './model/extract';
import { DEFAULT_LOOKBACK, TODAY, WEEK, dayMonth, plural } from './model/labels';
import { CHAPTERS, GROUP_BYS, groupDispatches, visibleRows, type ChapterId, type GroupBy } from './model/chapters';
import { focusWords, narrow, type Focus, type Narrowing } from './model/narrow';
import { replay, type Replay } from './model/replay';
import { LIFECYCLE } from './model/words';
import './components/charts/charts.css';
import './layout.css';
import './components/Replay/replay.css';

/* The dock opens on the dispatches closed by hand: the only ones that get a verdict, so its
 * groups agree with every figure in the chapters. */
const EMPTY: Narrowing = { focus: null, life: 'closedByHand', weeks: null, query: '' };

const longDay = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const REPLAYS: Kept<Replay> = { last: null };
const OPENED: Kept<ExtractReport> = { last: null };

/** How long an extract's lists are, which its record says without reading a dispatch. */
const inRecord = ({ gaps, fields, changed, newRefits }: D) => ({ gaps: gaps.length, fields: fields.length, changed: changed.length, newRefits: newRefits.length });

export function DebriefPage({ systemId: a0, weeks: a1, focus: a2 }: { systemId?: string; weeks?: string; focus?: string }) {
  const isExtractAddress = a0 === 'extract';
  const [{ systemId, weeks }, setScope] = useScope(isExtractAddress ? {} : { systemId: a0, weeks: a1 });
  const [mode, setMode] = useState<Mode>(isExtractAddress ? 'extract' : 'replay');
  const [extractId, setExtractId] = useState(extractById(isExtractAddress ? a1 : undefined)?.id ?? EXTRACTS[0].id);
  const [view, setView] = useState<ExtractView>(isExtractAddress && a2 === 'diagnostics' ? 'diagnostics' : 'aggregate');
  const [narrowing, setNarrowing] = useState<Narrowing>(EMPTY);
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string; animate: boolean } | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(false);
  const [chapter, setChapter] = useState<ChapterId>('verdict');
  const [groupBy, setGroupBy] = useState<GroupBy>('verdict');
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  // How the dock was widened: with the pointer it arrives, with T it's just there.
  const [wide, setWide] = useState<false | 'pointer' | 'key'>(false);
  const [theme, toggleTheme] = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);

  // Current directives: whatever the Directives page's store says now, so sanctioning one there changes the replay here.
  const store = useDirectivesStore((s) => s.directives);
  const directivesKey = store.map((r) => `${r.id}${r.status[0]}`).join();
  const directives = useMemo(() => directivesFrom(store), [directivesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = useRun(REPLAYS, `${systemId}:${weeks}:${directivesKey}`, () => replay(source(directives), { systemId, from: TODAY - weeks * WEEK, to: TODAY }));
  const extract = extractById(extractId)!;
  // The extract opens (and reads) when its view is shown, not before.
  const past = useRun(OPENED, `${mode === 'extract' ? 'open' : 'shut'}:${extractId}:${directivesKey}`, () => runExtract(extract, store));

  const run = mode === 'replay' ? current : { ...past, next: past.next.replay, shown: past.shown?.replay ?? null };
  const shown: Replay | null = run.shown;

  // Keep the address in step, without adding a Back step for every change.
  useEffect(() => {
    const to =
      mode === 'extract'
        ? `#/debrief/extract/${extractId}${view === 'diagnostics' ? '/diagnostics' : ''}`
        : `#/debrief${systemId !== 'all' || weeks !== DEFAULT_LOOKBACK ? `/${systemId}/${weeks}` : ''}`;
    navigate(to, true);
  }, [mode, extractId, view, systemId, weeks]);

  // A new scope, view or extract starts the list afresh: picks made on the old figures don't carry.
  const reset = () => {
    setNarrowing(EMPTY);
    setLimit(PAGE);
    setChosen({});
    setOpen(null);
  };

  // The story, once per load of the app: the panels rise as the page opens, and their content
  // draws itself in when the first run lands. After that, figures morph in place. Both are set
  // before the landed page is painted: its panels are already up, so they don't rise again, and
  // its content never shows a finished frame before it draws.
  const entrance = useEntrance();
  const told = useRef(entrance === 'story');
  const landed = shown !== null;
  const [land, setLand] = useState(false);
  useLayoutEffect(() => {
    if (!landed || !told.current) return;
    setLand(true);
    const t = setTimeout(() => setLand(false), 1400);
    return () => clearTimeout(t);
  }, [landed]);

  const rows = useMemo(() => (shown ? narrow(shown, narrowing) : []), [shown, narrowing]);
  const groups = useMemo(() => groupDispatches(rows, groupBy, shown?.scope.from ?? 0), [rows, groupBy, shown]);
  const visible = useMemo(() => visibleRows(groups, rows.length, chosen), [groups, rows.length, chosen]);
  const openRow = open && shown ? shown.dispatches.find((r) => r.dispatch.id === open.id) : undefined;

  const patch = (p: Partial<Narrowing>) => {
    setNarrowing((n) => ({ ...n, ...p }));
    setLimit(PAGE);
    setChosen({});
  };

  // What's narrowing the dock, each with its own way out. "By hand" has its own toggle.
  const chips: Chip[] = [];
  if (shown && narrowing.focus) chips.push({ key: 'focus', label: focusWords(shown, narrowing.focus), onClear: () => patch({ focus: null }) });
  if (shown && narrowing.weeks)
    chips.push({ key: 'weeks', label: `Weeks of ${dayMonth(shown.weeks[narrowing.weeks[0]].start)} to ${dayMonth(shown.weeks[narrowing.weeks[1]].start)}`, onClear: () => patch({ weeks: null }) });
  if (narrowing.life && narrowing.life !== 'closedByHand') chips.push({ key: 'life', label: LIFECYCLE[narrowing.life], onClear: () => patch({ life: null }) });

  const regroup = (g: GroupBy) => {
    setGroupBy(g);
    setChosen({});
    setLimit(PAGE);
  };
  const nextGroup = () => regroup(GROUP_BYS[(GROUP_BYS.findIndex((b) => b.id === groupBy) + 1) % GROUP_BYS.length].id);

  // A view picked with the pointer rises in; one picked with a key shows at once.
  const [arrive, setArrive] = useState(false);
  const changeMode = (m: Mode, key = false) => {
    if (m === mode) return;
    if (key) snapNextThumb();
    setArrive(!key);
    setMode(m);
    reset();
  };
  const changeView = (v: ExtractView, key = false) => {
    if (v === view) return;
    if (key) snapNextThumb();
    setArrive(!key);
    setView(v);
  };

  // J and K walk the dispatches that are showing. With every group folded, the first one opens.
  const step = (by: number) => {
    if (rows.length === 0) return;
    if (visible.length === 0) {
      setChosen((c) => ({ ...c, [groups[0].key]: true }));
      return;
    }
    const at = selected ? visible.findIndex((r) => r.dispatch.id === selected) : -1;
    const next = Math.max(0, Math.min(visible.length - 1, at < 0 ? (by > 0 ? 0 : visible.length - 1) : at + by));
    if (next >= limit) setLimit((l) => l + PAGE);
    const id = visible[next].dispatch.id;
    setSelected(id);
    // With the drawer open, J and K walk it through the dispatches without closing it.
    if (open) setOpen({ id, animate: false });
  };

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((o) => !o),
    keys: {
      j: () => step(1),
      ArrowDown: () => step(1),
      k: () => step(-1),
      ArrowUp: () => step(-1),
      Enter: () => selected && setOpen({ id: selected, animate: false }),
      '/': () => searchRef.current?.focus(),
      r: () => changeMode('replay', true),
      e: () => changeMode('extract', true),
      a: () => mode === 'extract' && changeView('aggregate', true),
      d: () => mode === 'extract' && changeView('diagnostics', true),
      // Esc steps back one layer: the drawer, the widened dock, what's picked, the weeks, the outcome, the search.
      Escape: () => {
        if (open) setOpen(null);
        else if (wide) setWide(false);
        else if (narrowing.focus) patch({ focus: null });
        else if (narrowing.weeks) patch({ weeks: null });
        else if (narrowing.life && narrowing.life !== 'closedByHand') patch({ life: 'closedByHand' });
        else if (narrowing.query) patch({ query: '' });
        else setSelected(null);
      },
      '[': () => setHideSide((h) => !h),
      t: () => setWide((w) => !w && 'key'),
      b: nextGroup,
      ...Object.fromEntries(
        CHAPTERS.map((c) => [
          c.key,
          () => {
            setWide(false);
            if (mode === 'extract' && view === 'diagnostics') changeView('aggregate', true);
            setChapter(c.id);
          },
        ]),
      ),
    },
  });

  // Close the drawer if what it showed has left the list (a new scope or extract).
  useEffect(() => {
    if (open && shown && !openRow) setOpen(null);
  }, [open, shown, openRow]);

  /* ---------- the opening sentence ---------- */

  const before = (pick: (r: Replay) => number) => (run.shown ? pick(run.shown) : null);
  const next = run.next;
  const expect = useMemo(
    () => (mode === 'replay' ? expectRun(source(directives), { systemId, from: TODAY - weeks * WEEK, to: TODAY }) : expectRun(extractSource(extract, store), extract)),
    [mode, directives, systemId, weeks, extract, store],
  );
  const scopeWords = (id: string) => (id === 'all' ? 'across every system' : `for ${systemName(id)}`);

  const head =
    mode === 'replay' ? (
      <RunHead
        eyebrow="Retrospective replay"
        note="Not a projection. Today’s directives and sanctioned refits, run over dispatches that already happened."
        waiting={`Replaying ${systemId === 'all' ? 'every system' : systemName(systemId)} over ${weeks} weeks`}
        step={run.step}
        done={run.done}
        lead={
          <>
            <p className="ol-lead-1">
              Today’s <Fig like="0" value={next.activeDirectives} ready={run.step >= 2} before={before((r) => r.activeDirectives)} /> {plural(next.activeDirectives, 'active directive', 'active directives')} and{' '}
              <Fig like="0" value={next.refits} ready={run.step >= 2} before={before((r) => r.refits)} /> sanctioned change {plural(next.refits, 'refit', 'refits')}, replayed over{' '}
              <Fig like={expect.digits('total')} value={next.population.total} ready={run.step >= 1} before={before((r) => r.population.total)} /> {plural(next.population.total, 'dispatch')} {scopeWords(systemId)} in the last {weeks} weeks.
            </p>
          </>
        }
        steps={[
          { running: `Reading dispatches, ${dayMonth(TODAY - weeks * WEEK)} to ${dayMonth(TODAY - 1)}`, done: <>Read {num(next.population.total)} dispatches</> },
          { running: 'Loading today’s directives and refits', done: <>{num(next.activeDirectives)} active {plural(next.activeDirectives, 'directive')}, {num(next.refits)} {plural(next.refits, 'refit')}, {num(next.hypothetical.length)} hypothetical</> },
          { running: `Matching ${num(next.population.closedByHand)} closed by hand`, done: <>Matched {num(next.population.closedByHand)}, one verdict each</> },
        ]}
      />
    ) : (
      <RunHead
        eyebrow="Historical extract"
        note={`Kept as it ran on ${longDay(extract.ranAt)}, by ${extract.by}. A past replay, not a record of what was silenced.`}
        waiting={`Opening ${extract.id}`}
        step={run.step}
        done={run.done}
        lead={
          <>
            <p className="ol-lead-1">
              <code>{extract.id}</code> replayed <Fig like={expect.digits('total')} value={next.population.total} ready={run.step >= 1} before={before((r) => r.population.total)} /> dispatches {scopeWords(extract.systemId)},{' '}
              {dayMonth(extract.from)} to {dayMonth(extract.to - 1)}, with the <Fig like="0" value={next.activeDirectives} ready={run.step >= 2} before={before((r) => r.activeDirectives)} /> {plural(next.activeDirectives, 'directive')} active on {dayMonth(extract.ranAt)}.
            </p>
          </>
        }
        steps={[
          { running: `Opening ${extract.id}`, done: <>Opened {extract.id}, {num(next.population.total)} dispatches</> },
          { running: `Loading the directives as of ${dayMonth(extract.ranAt)}`, done: <>{num(next.activeDirectives)} {plural(next.activeDirectives, 'directive')} active then, {num(next.refits)} {plural(next.refits, 'refit')}</> },
          { running: 'Reading its results', done: <>{num(next.population.closedByHand)} closed by hand, one verdict each</> },
        ]}
      />
    );

  const report = (
    <Report
      replay={shown}
      stale={!run.done}
      expect={expect}
      narrowing={narrowing}
      onFocus={(focus) => patch({ focus })}
      onLife={(life) => patch({ life })}
      onWeeks={(w) => patch({ weeks: w })}
      chapter={chapter}
      onChapter={setChapter}
      basis={mode === 'replay' ? 'Today’s directives and refits' : `Directives as of ${dayMonth(extract.ranAt)}`}
      land={land}
    />
  );

  const dock = (
    <Dispatches
      rows={rows}
      groups={groups}
      total={shown?.population.total ?? 0}
      groupBy={groupBy}
      onGroupBy={regroup}
      chosen={chosen}
      onToggleGroup={(key, on) => setChosen((c) => ({ ...c, [key]: on }))}
      chips={chips}
      handOnly={narrowing.life === 'closedByHand'}
      onHandOnly={() => patch({ life: narrowing.life === 'closedByHand' ? null : 'closedByHand' })}
      query={narrowing.query}
      onQuery={(query) => patch({ query })}
      searchRef={searchRef}
      selected={selected}
      onSelect={setSelected}
      onOpen={(id, how) => setOpen({ id, animate: how === 'pointer' })}
      limit={limit}
      onMore={() => setLimit((l) => (l < visible.length ? l + PAGE : l))}
      stale={!run.done}
      wide={wide !== false}
      onWide={(e) => setWide((w) => !w && (e.detail ? 'pointer' : 'key'))}
      showSystem={(shown ?? expect).scope.systemId === 'all'}
      ready={shown !== null}
      expect={expect}
    />
  );

  return (
    <div className="mn ol" ref={rootRef} data-hide-side={hideSide || undefined}>
      <Sidebar hidden={hideSide} page="debrief" onOpenPalette={() => setPaletteOpen(true)} theme={theme} onToggleTheme={toggleTheme} />

      <section className="mn-detail ol-pane ol-rpane">
        <ReplayBar
          mode={mode}
          onMode={(m) => changeMode(m)}
          systemId={systemId}
          onSystem={(id) => {
            setScope({ systemId: id });
            reset();
          }}
          weeks={weeks}
          onWeeks={(w) => {
            setScope({ weeks: w });
            reset();
          }}
          extractId={extractId}
          onExtract={(id) => {
            setExtractId(id);
            reset();
          }}
          view={view}
          onView={(v) => changeView(v)}
          hideSide={hideSide}
          onToggleSide={() => setHideSide((h) => !h)}
          asOf={TODAY}
        />

        <div className="ol-desk" data-wide={wide || undefined}>
        <div className="ol-scroll ol-desk-main">
          <div className="ol-rpage" data-enter={(entrance === 'story' && !landed) || undefined} data-arrive={arrive || undefined} data-mode={mode} key={`${mode}:${view}`}>
            {head}
            {mode === 'extract' && view === 'diagnostics' ? (
              <div data-sheen-stale={(past.shown && !past.done) || undefined} aria-busy={!past.done} className="ol-stale">
                {past.shown ? (
                  <Diagnostics
                    d={past.shown.diagnostics}
                    from={past.shown.extract.from}
                    to={past.shown.extract.to}
                    unknowns={past.shown.replay.unknowns}
                    unknownTotal={past.shown.replay.groups.unknown}
                    onPick={(focus) => {
                      setView('aggregate');
                      patch({ focus });
                    }}
                  />
                ) : (
                  <DiagnosticsSkeleton expect={expect} {...inRecord(past.next.diagnostics)} />
                )}
              </div>
            ) : (
              report
            )}
          </div>
        </div>
        {dock}
        </div>

        {openRow && <Trace key={openRow.dispatch.id} replayed={openRow} animate={open!.animate} onClose={() => setOpen(null)} basis={mode === 'replay' ? 'today' : extract.ranAt} />}

        <footer className="ol-keys" aria-label="Keyboard shortcuts">
          <span>
            <kbd>R</kbd>
            <kbd>E</kbd> Replay, extract
          </span>
          {mode === 'extract' && (
            <span>
              <kbd>A</kbd>
              <kbd>D</kbd> Aggregate, diagnostics
            </span>
          )}
          <span>
            <kbd>1</kbd>
            <kbd>5</kbd> Chapter
          </span>
          <span>
            <kbd>J</kbd>
            <kbd>K</kbd> Dispatch
          </span>
          <span>
            <kbd>B</kbd> Group
          </span>
          <span>
            <kbd>T</kbd> Widen
          </span>
          <span>
            <kbd>↵</kbd> Its replay
          </span>
          <span>
            <kbd>/</kbd> Search
          </span>
          <span>
            <kbd>Esc</kbd> Step back
          </span>
          <span>
            <kbd>[</kbd> Sidebar
          </span>
          <span>
            <kbd>⌘K</kbd> Commands
          </span>
        </footer>
      </section>

      <AnalysisPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        page="debrief"
        onSystem={(id) => {
          snapNextChange();
          setMode('replay');
          setScope({ systemId: id });
          reset();
        }}
        onWeeks={(w) => {
          snapNextChange();
          setMode('replay');
          setScope({ weeks: w });
          reset();
        }}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        {(close) => (
          <Command.Group heading="Debrief">
            <Command.Item value="current replay today directives" onSelect={close(() => changeMode('replay', true))}>
              <History size={15} />
              Current replay
            </Command.Item>
            {EXTRACTS.map((e) => (
              <Command.Item
                key={e.id}
                value={`historical extract ${e.id} ${e.title}`}
                onSelect={close(() => {
                  snapNextThumb();
                  setMode('extract');
                  setExtractId(e.id);
                  reset();
                })}
              >
                <FileArchive size={15} />
                <span className="mn-truncate">
                  {e.id} · {e.title}
                </span>
              </Command.Item>
            ))}
            <Command.Item value="extract diagnostics data quality" onSelect={close(() => { setMode('extract'); changeView('diagnostics', true); })}>
              <Stethoscope size={15} />
              Extract diagnostics
            </Command.Item>
            <Command.Item value="show dispatches closed by hand nothing explains gaps" onSelect={close(() => patch({ focus: { kind: 'verdict', verdict: 'none' } as Focus }))}>
              <Eye size={15} />
              Show what nothing explains
            </Command.Item>
            <Command.Item value="show dispatches closed by hand" onSelect={close(() => patch({ life: 'closedByHand' }))}>
              <Hand size={15} />
              Show {LIFECYCLE.closedByHand.toLowerCase()}
            </Command.Item>
          </Command.Group>
        )}
      </AnalysisPalette>
    </div>
  );
}
