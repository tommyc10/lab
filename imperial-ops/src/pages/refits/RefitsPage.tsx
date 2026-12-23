/* The refits page: every stretch of planned work, in place now, coming up or over.
 * A real feed has a hundred and fifty of them, so the page never shows them all at once.
 * They're sorted into categories (each crew, or each family of device where nobody set a
 * crew), and one category at a time is drawn on a timeline, ten refits to a page.
 *
 * This file owns the page's state and wires the pieces together:
 *
 *   Sidebar         navigation (shared with the other pages)
 *   CrewList       the list column: the categories, what's in place and late in each
 *   RefitsBar      the pane toggles and the time now
 *   CrewTimeline   the picked category: a bar per refit on a timeline
 *   RefitDetail    the picked refit, in a rail that opens when one is picked
 *   RefitLanes     …with its own timeline, among its neighbours
 *   RefitPlan …and its refit plan: what happens to the dispatches filed against
 *                   it while the work runs. M plans one for the picked refit.
 *   RefitsPalette / Tour   on top when opened
 *
 * The state is small: the search, which category is picked, and which refit (it's in the
 * address, so a refit can be linked to). A window's status is never stored; it's worked
 * out from its times and the time now (see model/refits.ts). The plans live in a store
 * (hooks/usePlansStore.ts) so they outlast a visit; the plan form's state is the page's, so
 * its one key listener can give Esc and ⌘↵ to the form while it's open.
 *
 * Until the refits land (hooks/useFetched.ts) the page is its own skeleton: what's known is real, the
 * rest are shapes. A linked refit keeps its place in the address and its rail beside the timeline,
 * and is opened, or dropped if there's no such refit, when they do. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { PaneToggles } from '../../components/PaneToggles';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { NOW } from '../../lib/clock';
import { navigate } from '../../lib/route';
import { REFITS_TOUR } from '../../../tours/refits';
import { Tour } from '../../../tours/Tour';
import { tourMode, useTour } from '../../../tours/useTour';
import { CrewList } from './components/CrewList/CrewList';
import { CrewTimeline } from './components/CrewTimeline/CrewTimeline';
import { RefitsPalette } from './components/Palette/RefitsPalette';
import { RefitDetail, RefitDetailSkeleton } from './components/RefitDetail/RefitDetail';
import { RefitLanes, RefitLanesSkeleton } from './components/RefitLanes/RefitLanes';
import { RefitsBar } from './components/RefitsBar/RefitsBar';
import { RefitPlan, RefitPlanSkeleton } from './components/RefitPlan/RefitPlan';
import { SAMPLES } from './data/mockData';
import { DISPATCHES } from './data/planData';
import { usePlanForm } from './hooks/usePlanForm';
import { usePlansStore } from './hooks/usePlansStore';
import { planLive, planStart, withRefit } from './model/plans';
import { categorise, crewFor, crewsOf } from './model/categories';
import type { Refit, Sample } from './model/types';
import { crewOf, sortRefits } from './model/refits';
import './RefitsPage.css';

export function RefitsPage({ initialId }: { /** Open on this refit (a link: its dispatch number). */ initialId?: string }) {
  const landed = useFetched('refits');
  // The prototype's clock is frozen. In the real app this is the time now, refreshed every minute.
  const now = NOW.getTime();
  // Prototype only: two made-up estates, to see the page with neat data and with a real feed's shape.
  const [sample, setSample] = useState<Sample>(() => (sessionStorage.getItem('mn-refits-sample') === 'busy' ? 'busy' : 'tidy'));
  const refits = useMemo(() => (landed ? sortRefits(SAMPLES[sample], now) : []), [landed, sample, now]);
  const categories = useMemo(() => categorise(refits), [refits]);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [groupKey, setGroupKey] = useState<string | null>(null);
  // A linked refit is looked up once, as the refits land, and opens with its category showing. Done
  // while rendering, so the first thing drawn after the skeleton already has it.
  const [opened, setOpened] = useState(false);
  if (landed && !opened) {
    const linked = refits.find((w) => w.id === initialId);
    setOpened(true);
    setSelectedKey(linked?.key ?? null);
    setGroupKey(linked ? categories.of(linked).key : null);
  }
  /** The refit the address asks for, while it's on its way and hasn't been closed. */
  const awaited = landed || opened ? undefined : initialId;
  /** Close the rail. Before its refit lands, that's also not opening it when it does. */
  const close = () => {
    setOpened(true);
    setSelectedKey(null);
  };
  // Whether the refit showing was picked with the pointer: then its timeline draws itself in.
  // Moved to with J and K, it's simply there.
  const [byPointer, setByPointer] = useState(false);
  const [query, setQuery] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(false);
  const [hideList, setHideList] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);
  const plans = usePlansStore((s) => s.plans);
  const form = usePlanForm();
  const mainRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);
  const tour = useTour(REFITS_TOUR.length, { auto: false, seenKey: 'mn-refits-tour-seen' });
  // The order the timeline is showing the refits in, for J and K (it reports its own).
  const order = useRef<string[]>([]);
  const onOrder = useCallback((keys: string[]) => {
    order.current = keys;
  }, []);

  /** Every word of the search appears somewhere in the refit: dispatch, name, devices, crew or who raised it. */
  const matches = (w: Refit, search: string) => {
    const crew = crewOf(w.crewId);
    const haystack = `${w.id} ${w.name} ${w.devices} ${crew.name} ${crew.unit} ${w.raisedBy}`.toLowerCase();
    return search.toLowerCase().split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
  };

  // The search first, so the categories and their counts describe what it found.
  const found = useMemo(() => refits.filter((w) => matches(w, query)), [refits, query]);
  const crews = useMemo(() => crewsOf(found, now, categories), [found, now, categories]);
  const crew = crewFor(crews, groupKey);

  // The rail shows a refit only while the search still has it.
  const selected = found.find((w) => w.key === selectedKey) ?? null;
  // A plan ends with its refit, so one closed early cuts its plan short.
  const plan = selected && plans[selected.key] ? withRefit(plans[selected.key], selected) : undefined;
  // Dispatches filed against the picked refit so far, newest first.
  const dispatches = useMemo(() => (selected ? DISPATCHES[sample].filter((t) => t.refitKey === selected.key && t.filedAt <= now).reverse() : []), [selected, sample, now]);
  // A plan can be started for work still to come, or changed while it hasn't ended.
  const plannable = !!selected && !selected.closedAt && (!plan || planLive(plan, now) || now < planStart(plan));
  const startPlan = (via: 'key' | 'pointer') => selected && plannable && form.open(selected, plan, now, via);

  // The form belongs to one refit: picking another puts it away.
  useEffect(() => {
    if (form.refitKey && form.refitKey !== selected?.key) form.close();
  }, [selected?.key]);

  // Keep the address in step, without adding a Back step for every J and K. Not before the refits
  // land: until then the address is what says which one to open.
  useEffect(() => {
    if (!landed) return;
    navigate(`#/refits${selected ? `/${selected.id}` : ''}`, true);
  }, [landed, selected]);

  // Keep the picked lane in sight when J and K move it (the pager follows it onto the next page).
  useEffect(() => {
    mainRef.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedKey]);

  /** Pick a refit with the pointer (a lane, a neighbour in the rail, the command menu).
   *  If it's in another category or the search would hide it, they give way. */
  const select = (key: string) => {
    const w = refits.find((w) => w.key === key);
    if (!w) return;
    setByPointer(true);
    setSelectedKey(key);
    if (!matches(w, query)) setQuery('');
    // "Every refit" has it whatever its category; any other category gives way to the window's own.
    if (!crew?.refits.includes(w)) setGroupKey(categories.of(w).key);
  };

  /** Move the selection up or down the timeline. */
  const move = (step: number) => {
    const keys = order.current;
    const next = keys[Math.min(keys.length - 1, Math.max(0, keys.indexOf(selected?.key ?? '') + step))];
    if (next) {
      setByPointer(false);
      setSelectedKey(next);
    }
  };

  // The tour's last step points at the rail, so it starts with a refit picked.
  const startTour = () => {
    if (!landed) return;
    setHideSide(false);
    setHideList(false);
    setPaletteOpen(false);
    if (!selected && order.current[0]) setSelectedKey(order.current[0]);
    tour.start();
  };

  useKeyboardShortcuts({
    tourOpen: tour.open,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((open) => !open),
    decisionOpen: !!form.refitKey,
    onCancelDecision: form.close,
    onSubmitDecision: () => form.submit(now),
    keys: {
      m: () => startPlan('key'),
      j: () => move(1),
      ArrowDown: () => move(1),
      k: () => move(-1),
      ArrowUp: () => move(-1),
      '/': () => searchRef.current?.focus(),
      '[': () => setHideSide((hidden) => !hidden),
      ']': () => setHideList((hidden) => !hidden),
      '?': startTour,
      // Esc puts the rail away.
      ...(selected || awaited ? { Escape: close } : {}),
    },
  });

  return (
    <div className="mn cw" ref={rootRef} inert={tour.open} data-hide-side={hideSide || undefined} data-hide-list={hideList || undefined}>
      <Sidebar
        hidden={hideSide}
        page="refits"
        onOpenPalette={() => setPaletteOpen(true)}
        onStartTour={startTour}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <CrewList
        hidden={hideList}
        loading={!landed}
        crews={crews}
        crew={crew}
        onPick={setGroupKey}
        noun={categories.noun}
        query={query}
        onQuery={setQuery}
        searchRef={searchRef}
      />

      <section className="mn-detail cw-pane">
        {!landed && (
          <span className="mn-sr" role="status">
            Fetching {awaited ?? 'the refits'}…
          </span>
        )}
        <RefitsBar
          toolbar={
            <PaneToggles
              hideSide={hideSide}
              hideList={hideList}
              onToggleSide={() => setHideSide((hidden) => !hidden)}
              onToggleList={() => setHideList((hidden) => !hidden)}
              listLabel="Category list"
            />
          }
          now={now}
          sample={sample}
          onSample={(next) => {
            sessionStorage.setItem('mn-refits-sample', next);
            setSample(next);
            setSelectedKey(null);
            setGroupKey(null);
            setQuery('');
          }}
        />

        {/* The timeline, and beside it the rail, which is only there while a refit is picked. */}
        <div className="cw-frame" data-rail={selected || awaited ? true : undefined}>
          <div className="cw-frame-main" ref={mainRef}>
            <CrewTimeline
              // A crew has one or two refits in place at a time; a linked one tends to have company.
              loading={landed ? null : { lanes: awaited ? 2 : 1 }}
              crew={crew}
              now={now}
              selectedKey={selected?.key ?? null}
              onSelect={select}
              onOrder={onOrder}
              plans={plans}
            />
          </div>
          {(selected || awaited) && (
            <aside className="cw-rail" aria-label="The picked refit" aria-busy={!landed}>
              <button className="mn-icon-btn cw-rail-close" onClick={close} aria-label="Close" title="Close  Esc">
                <X size={15} />
              </button>
              {selected ? (
                <RefitDetail
                  refit={selected}
                  all={refits}
                  now={now}
                  onSelect={select}
                  timeline={<RefitLanes refit={selected} all={refits} now={now} categories={categories} onSelect={select} animate={byPointer} />}
                  plan={<RefitPlan refit={selected} plan={plan} dispatches={dispatches} now={now} form={form} />}
                />
              ) : (
                awaited && <RefitDetailSkeleton id={awaited} timeline={<RefitLanesSkeleton />} plan={<RefitPlanSkeleton />} />
              )}
            </aside>
          )}
        </div>
      </section>

      <RefitsPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        refits={refits}
        now={now}
        onSelect={select}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartTour={startTour}
        planFor={plannable ? selected : null}
        onPlan={() => startPlan('key')}
      />

      {/* Rendered into <body>, outside the page, which is inert while the tour shows. */}
      {tour.open &&
        createPortal(
          <Tour steps={REFITS_TOUR} index={tour.index} onIndex={tour.go} onDone={tour.finish} lite={tourMode()} />,
          document.body,
        )}
    </div>
  );
}
