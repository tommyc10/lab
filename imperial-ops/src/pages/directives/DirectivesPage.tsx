/* The directives page. This file owns the page's state and wires the pieces together:
 *
 *   Sidebar      navigation (shared with the other pages), with this page's pinned crews in it
 *   DirectiveList     finding directives: crew filter, search, status tabs, sort
 *   OvernightBlock   what the last three refreshes found, pinned above the directives until it is dealt with
 *   UnseenList   the Unseen tab: older suggestions nobody decided on, in place of the directives
 *   DirectiveDetail   the selected directive, and the decision form
 *   SuggestionDetail   the selected suggestion, overnight or unseen: petition it or dismiss it
 *   BreachesPanel / CommandPalette   on top when opened
 *   BreachView one breach, in a popup over the page when a row is clicked
 *   Tour         the guided tour, over everything (its code lives in tours/)
 *
 * Until the directives land (hooks/useFetched) the list and the pane are shapes, each in its own layout
 * (RowShape, OvernightSkeleton, DirectiveSkeleton). There are no directives to act on yet, so the keys that
 * need one do nothing, and a directive the address names stays named until it can be opened.
 *
 * Data flows down as props; changes come back up as callbacks (onSelect, onAction…). */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { CommandPalette } from './components/CommandPalette/CommandPalette';
import { DecisionToast } from './components/common/DecisionToast';
import { SuggestionToast } from './components/common/SuggestionToast';
import { BreachesPanel } from './components/Breaches/BreachesPanel';
import { BreachView } from './components/Breaches/BreachView';
import { DirectiveDetail } from './components/DirectiveDetail/DirectiveDetail';
import { DirectiveSkeleton, OPENS_ON, USUAL } from './components/DirectiveDetail/DirectiveSkeleton';
import { OvernightBlock, OvernightSkeleton } from './components/DirectiveList/OvernightBlock';
import { DirectiveList } from './components/DirectiveList/DirectiveList';
import { UnseenList } from './components/DirectiveList/UnseenList';
import { SuggestionButtons, SuggestionDetail } from './components/SuggestionDetail/SuggestionDetail';
import { PaneToggles } from '../../components/PaneToggles';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { waveRun, type WaveRun } from '../../components/Wave/WaveSwap';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { NOW } from '../../lib/clock';
import { navigate } from '../../lib/route';
import { TOUR_STEPS } from '../../../tours/directives';
import { Tour } from '../../../tours/Tour';
import { tourMode, useTour } from '../../../tours/useTour';
import { CURRENT_USER, allBreaches, crewById } from './data/mockData';
import { MORNING_RUNS, REFRESH_NIGHTS, SUGGESTIONS } from './data/overnightData';
import { useDecision } from './hooks/useDecision';
import { usePaneMode } from './hooks/usePaneMode';
import { usePinnedCrews, type Pin } from './hooks/usePinnedCrews';
import { useDirectiveView } from './hooks/useDirectiveView';
import { useDirectivesStore } from './hooks/useDirectivesStore';
import { useSuggestions, type Suggested } from './hooks/useSuggestions';
import { groupKey } from './model/browse';
import { actionsFor } from './model/policy';
import { canTighten, isUnseen, petitionedFrom } from './model/suggestions';
import type { Directive, RelatedBreach, DirectiveAction } from './model/types';

/** What there is to show while the directives are on their way. */
const NONE: Directive[] = [];

/** How long the overnight block takes to fade out; its exit in OvernightBlock.css is the same length. */
const BLOCK_EXIT_MS = 150;

/** How long a single row takes to go; its exit in DirectiveList.css is the same length. */
const ROW_EXIT_MS = 150;

/** How long an arrival stays marked: long enough to play once, then it is an ordinary row again. */
const ARRIVE_MS = 600;

export function DirectivesPage({
  initialDirectiveId,
  initialCrew,
}: {
  /** Open on this directive (a link from another page). */
  initialDirectiveId?: string;
  /** Open filtered to this crew (a pinned crew in the sidebar, picked on another page). */
  initialCrew?: Pin | null;
}) {
  const ready = useFetched('directives');
  const fetched = useDirectivesStore((s) => s.directives);
  const directives = ready ? fetched : NONE;
  const { view, update, visible, counts } = useDirectiveView(directives, initialCrew ? { groupBy: initialCrew.by, crewId: initialCrew.id } : undefined);
  const [pins, togglePin] = usePinnedCrews();
  // A directive's id, or an overnight suggestion's: both are rows in the same list.
  const [selectedId, setSelectedId] = useState<string | null>(initialDirectiveId ?? null);
  const overnight = useSuggestions();
  // Folded to its heading at first, so a busy night doesn't push the directives down the list. O, the
  // heading, an undo or a link to one of its suggestions opens it.
  const [overnightCollapsed, setOvernightCollapsed] = useState(() => !overnight.recent.some((item) => item.suggestion.id === initialDirectiveId));
  // Three small arrivals and departures in the overnight flow. Like the decision form, they
  // only play when the action came from the pointer: what the keyboard does happens at once.
  //   arrivedId      the directive a suggestion has just become, so its row can travel into the list
  //   retuned        set for a moment after a threshold moves, so the changed numbers arrive
  //   leavingBlock   the block's last contents, kept on screen while it fades out
  const [arrivedId, setArrivedId] = useState<string | null>(null);
  const [retuned, setRetuned] = useState(0);
  const [leavingBlock, setLeavingBlock] = useState<Suggested[] | null>(null);
  //   leavingRow     a suggestion just dealt with by pointer, kept in its place while it fades
  const [leavingRow, setLeavingRow] = useState<Suggested | null>(null);
  // The same for a directive a decision has just taken off the list, and where in the list it was.
  const [leavingDirective, setLeavingDirective] = useState<{ directive: Directive; at: number } | null>(null);
  // The selected directive's not-chatter note is being written or changed.
  const [flagging, setFlagging] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [breachesOpen, setBreachesOpen] = useState(false);
  // The breach that's open, and the directive it was opened from.
  const [opened, setOpened] = useState<{ directiveId: string; breach: RelatedBreach } | null>(null);
  const [hideSide, setHideSide] = useState(false);
  const [hideList, setHideList] = useState(false);
  // Keyboard-opened decisions appear instantly; pointer-opened ones animate in.
  const [composerVia, setComposerVia] = useState<'key' | 'pointer'>('pointer');
  const [theme, toggleTheme] = useTheme();
  const [detailRef, mode] = usePaneMode();
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);
  const passFocus = useRef(-1);
  const searchRef = useRef<HTMLInputElement>(null);
  const breachSearchRef = useRef<HTMLInputElement>(null);
  const tour = useTour(TOUR_STEPS.length, { auto: ready });
  // Whether the tour opened the decision form (to show it), so it only closes its own.
  const tourDecision = useRef(false);

  // A decision just applied. In the wide layout, while its directive stays in the list, a wave
  // carries the form into the directive's card, which says what was done (green when the directive now
  // silences, as green means active; grey when it stops). Otherwise, a toast says it.
  const [decided, setDecided] = useState<{ directiveId: string; action: DirectiveAction; reason: string; run: WaveRun } | null>(null);
  const decision = useDecision((directive, action, reason, via) => {
    const stays = view.status === 'all' || view.status === directive.status;
    // Green only when the directive now silences: a window that starts later leaves it off for now.
    if (mode !== 'narrow' && stays) setDecided({ directiveId: directive.id, action, reason, run: waveRun(null, directive.status === 'active' ? 'green' : 'grey') });
    else toast.custom(() => <DecisionToast directive={directive} />);
    // `visible` is from just before the decision landed, so the directive is still in it, unless
    // the list has been changed to one that never had it.
    const at = visible.findIndex((r) => r.id === directive.id);
    if (stays || at < 0) return;
    // It leaves the list: step to the next one, unless someone has already moved on.
    const next = visible[at + 1] ?? visible[at - 1];
    setSelectedId((id) => (id === directive.id ? (next?.id ?? null) : id));
    if (via === 'pointer') {
      const leaving = { directive, at };
      setLeavingDirective(leaving);
      setTimeout(() => setLeavingDirective((row) => (row === leaving ? null : row)), ROW_EXIT_MS);
    }
  });
  // The card says it only while its directive is the one showing.
  useEffect(() => {
    if (decided && decided.directiveId !== selectedId) setDecided(null);
  }, [selectedId]);

  // Suggestions follow the crew filter and the search like everything else. The overnight
  // block's wait with the petitioned directives; the older, unseen ones have a tab of their own.
  const words = view.query.toLowerCase().split(/\s+/).filter(Boolean);
  const inScope = ({ suggestion: s, directive }: Suggested) =>
    ready &&
    (view.crewId === 'all' || groupKey(directive, view.groupBy) === view.crewId) &&
    words.every((word) => `${s.id} ${s.name} ${crewById(s.crewId).name}`.toLowerCase().includes(word));
  const inBlock = overnight.recent.filter(inScope);
  const suggestions = view.status === 'all' || view.status === 'petitioned' ? inBlock : [];
  const unseenAll = overnight.unseen.filter(inScope);
  const onUnseen = view.status === 'unseen';
  const unseen = onUnseen ? unseenAll : [];

  const selected = directives.find((r) => r.id === selectedId) ?? null;
  const suggested = [...suggestions, ...unseen].find((item) => item.suggestion.id === selectedId) ?? null;
  // An open breach belongs to one directive (or suggestion): moving to another puts it away.
  const owner = selected ?? suggested?.directive ?? null;
  const breach = owner && opened?.directiveId === owner.id ? opened.breach : null;
  useEffect(() => {
    setOpened(null);
    setFlagging(false);
  }, [selectedId]);
  // What Previous and Next walk: every breach a directive matched, or the sample a suggestion shows.
  const among = useMemo(() => (selected ? allBreaches(selected) : (owner?.related ?? [])), [selected, owner]);
  const openBreach = (breach: RelatedBreach) => owner && setOpened({ directiveId: owner.id, breach });
  /** With a breach open, move to the next or previous of the directive's breaches in its place. */
  const stepBreach = (by: number) => {
    if (!owner || !breach) return;
    const at = Math.max(0, among.findIndex((i) => i.id === breach.id));
    openBreach(among[Math.min(among.length - 1, Math.max(0, at + by))]);
  };

  // What the block, or the Unseen tab, draws: its open suggestions, plus one on its way out,
  // back in its own place. (Undone before its exit ends, it's open again, so it isn't drawn twice.)
  const order = (item: Suggested) => SUGGESTIONS.findIndex((s) => s.id === item.suggestion.id);
  const withLeaving = (items: Suggested[], unseenList: boolean) =>
    leavingRow &&
    isUnseen(leavingRow.suggestion) === unseenList &&
    !items.some((item) => item.suggestion.id === leavingRow.suggestion.id)
      ? [...items, leavingRow].sort((a, b) => order(a) - order(b))
      : items;
  const blockItems = withLeaving(suggestions, false);

  // Every row J and K can reach, top to bottom: the overnight block, then the directives. On the
  // Unseen tab, its suggestions.
  const rows = onUnseen
    ? unseen.map((item) => item.suggestion.id)
    : [...(overnightCollapsed ? [] : suggestions.map((item) => item.suggestion.id)), ...visible.map((r) => r.id)];
  const rowKey = rows.join();

  // Keep the selection valid: if the list no longer shows what's selected, pick its first directive.
  // While the directives are on their way there's nothing to check it against, so a linked one is kept.
  // A layout effect, so the first directive is open in the same frame the list lands.
  useLayoutEffect(() => {
    if (!ready) return;
    if (!rows.length) return setSelectedId(null);
    if (!selectedId || !rows.includes(selectedId)) setSelectedId(visible[0]?.id ?? rows[0]);
  }, [ready, rowKey, selectedId]);

  /** Start a decision on the selected directive, if that action is allowed. */
  const act = (action: DirectiveAction, via: 'key' | 'pointer') => {
    if (!selected || !actionsFor(selected).includes(action)) return;
    setBreachesOpen(false); // the form lives in the detail pane, so leave the panels first
    setOpened(null);
    setFlagging(false);
    setComposerVia(via);
    decision.open(selected, action);
  };

  /** Write or change the selected directive's not-chatter note. */
  const flag = () => {
    if (!selected) return;
    decision.close();
    setFlagging(true);
  };

  const saveFlag = (note: string) => {
    if (!selected) return;
    useDirectivesStore.getState().flag(selected.id, note);
    setFlagging(false);
  };

  /** Take the note off. It's the only copy of what someone wrote, so the toast can put it back,
   *  unless someone has written a new one since. */
  const removeFlag = () => {
    if (!selected?.flag) return;
    const { id, flag } = selected;
    const removal = useDirectivesStore.getState().unflag(id).record.at(-1)!;
    toast.custom((toastId) => (
      <SuggestionToast
        title={`Note removed from ${id}`}
        sub="The directive carries on as it is"
        action="Undo"
        onAction={() => {
          if (!useDirectivesStore.getState().directives.find((r) => r.id === id)?.flag) useDirectivesStore.getState().unremove(id, flag, removal);
          toast.dismiss(toastId);
        }}
      />
    ));
  };

  /** Move the selection up or down the list. */
  const move = (step: number) => {
    const next = rows[Math.min(rows.length - 1, Math.max(0, rows.indexOf(selectedId ?? '') + step))];
    if (next) setSelectedId(next);
  };

  /** After a suggestion is dealt with, step to the next one waiting, or back to the directives. */
  const leave = ({ suggestion }: Suggested, via: 'key' | 'pointer') => {
    const list = isUnseen(suggestion) ? unseen : suggestions;
    const rest = list.filter((item) => item.suggestion.id !== suggestion.id);
    // The block's last one: the block fades out with it, rather than vanishing and jolting the directives up.
    if (via === 'pointer' && rest.length === 0 && list === suggestions) {
      setLeavingBlock(suggestions);
      setTimeout(() => setLeavingBlock(null), BLOCK_EXIT_MS);
    } else if (via === 'pointer') {
      // Otherwise just its row goes, before the rows below close up.
      const item = list.find((s) => s.suggestion.id === suggestion.id)!;
      setLeavingRow(item);
      setTimeout(() => setLeavingRow((row) => (row === item ? null : row)), ROW_EXIT_MS);
    }
    const next = rest[list.findIndex((item) => item.suggestion.id === suggestion.id)] ?? rest[rest.length - 1];
    setOpened(null);
    setSelectedId(next?.suggestion.id ?? visible[0]?.id ?? null);
  };

  /** Turn a suggestion into a petitioned directive. It joins the list, waiting for sanction. */
  const petition = (item: Suggested, via: 'key' | 'pointer' = 'pointer') => {
    const directive = petitionedFrom(item.suggestion, item.directive, item.match, CURRENT_USER, NOW.toISOString());
    useDirectivesStore.getState().petition(directive);
    overnight.handle(item.suggestion.id);
    leave(item, via);
    if (via === 'pointer') {
      setArrivedId(directive.id);
      setTimeout(() => setArrivedId(null), ARRIVE_MS);
    }
    toast.custom((id) => (
      <SuggestionToast
        title={`${directive.id} petitioned`}
        sub="Waiting for sanction, with the other petitioned directives"
        action="View"
        onAction={() => {
          update({ status: 'all', query: '', crewId: 'all' });
          setSelectedId(directive.id);
          toast.dismiss(id);
        }}
      />
    ));
  };

  const dismiss = (item: Suggested, via: 'key' | 'pointer' = 'pointer') => {
    const { id } = item.suggestion;
    overnight.handle(id);
    leave(item, via);
    toast.custom((toastId) => (
      <SuggestionToast
        title={`${id} dismissed`}
        sub="It won't be suggested again unless the pattern changes"
        action="Undo"
        onAction={() => {
          overnight.restore(id);
          if (!isUnseen(item.suggestion)) setOvernightCollapsed(false);
          setSelectedId(id);
          toast.dismiss(toastId);
        }}
      />
    ));
  };

  /** Tighten the selected suggestion to the threshold that hides no real breach. */
  const tighten = () => {
    if (!suggested || !canTighten(suggested.suggestion, suggested.match, suggested.threshold)) return;
    overnight.setThreshold(suggested.suggestion, suggested.suggestion.threshold.safe ?? null);
  };

  /** A threshold moved with the pointer: let the numbers it changed arrive (see SuggestionDetail). */
  const retune = (item: Suggested, value: number | null) => {
    overnight.setThreshold(item.suggestion, value);
    setRetuned(Date.now());
    setTimeout(() => setRetuned(0), ARRIVE_MS);
  };

  /** Jump to the overnight block, opening it if it was folded away (and leaving a tab that hides it). */
  const toOvernight = () => {
    if (!inBlock.length) return;
    if (!suggestions.length) update({ status: 'all' });
    setOvernightCollapsed(false);
    if (!suggested || isUnseen(suggested.suggestion)) setSelectedId(inBlock[0].suggestion.id);
  };

  /** Start the tour with everything it points at on screen, on a directive that's waiting for a decision. */
  const startTour = () => {
    if (!ready) return; // nothing to point at yet
    setHideSide(false);
    setHideList(false);
    setBreachesOpen(false);
    setOpened(null);
    setPaletteOpen(false);
    if (selected?.status !== 'petitioned') {
      const waiting = visible.find((r) => r.status === 'petitioned');
      if (waiting) setSelectedId(waiting.id);
    }
    tour.start();
  };

  // The step about the decision form opens one on the selected directive; the others put it away again.
  const tourStep = tour.open ? TOUR_STEPS[tour.index] : null;
  useEffect(() => {
    if (tourStep?.showsDecision && selected && !decision.target) {
      tourDecision.current = true;
      setComposerVia('pointer');
      decision.open(selected, actionsFor(selected)[0]);
    } else if (!tourStep?.showsDecision && tourDecision.current) {
      tourDecision.current = false;
      decision.close();
    }
  }, [tourStep]);

  useKeyboardShortcuts({
    tourOpen: tour.open,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((open) => !open),
    decisionOpen: decision.target !== null,
    onCancelDecision: decision.close,
    onSubmitDecision: () => decision.submit('key'),
    keys: {
      // Esc steps back one layer at a time: the breach first, then the breach list.
      Escape: () => (breach ? setOpened(null) : setBreachesOpen(false)),
      s: () => act('sanction', 'key'),
      // X turns down whatever is selected: a suggestion is dismissed, a petitioned directive denied.
      x: () => (suggested ? dismiss(suggested, 'key') : act('deny', 'key')),
      p: () => suggested && petition(suggested, 'key'),
      t: tighten,
      e: () => act('enforce', 'key'),
      r: () => act('rescind', 'key'),
      f: flag,
      // While a breach's popup is open, the page behind it stays as it is: J and K walk
      // the directive's breaches instead of the list.
      ...(breach && {
        j: () => stepBreach(1),
        ArrowDown: () => stepBreach(1),
        k: () => stepBreach(-1),
        ArrowUp: () => stepBreach(-1),
      }),
      ...(!breach && {
        j: () => move(1),
        ArrowDown: () => move(1),
        k: () => move(-1),
        ArrowUp: () => move(-1),
        '/': () => (breachesOpen ? breachSearchRef : searchRef).current?.focus(),
        '[': () => setHideSide((hidden) => !hidden),
        ']': () => setHideList((hidden) => !hidden),
        o: toOvernight,
        '?': startTour,
      }),
    },
  });

  const toolbar = (
    <PaneToggles
      passFocus={passFocus}
      hideSide={hideSide}
      hideList={hideList}
      onToggleSide={() => setHideSide((hidden) => !hidden)}
      onToggleList={() => setHideList((hidden) => !hidden)}
    />
  );

  return (
    <div className="mn mn-directives" ref={rootRef} inert={tour.open} data-hide-side={hideSide || undefined} data-hide-list={hideList || undefined}>
      <Sidebar
        hidden={hideSide}
        page="directives"
        onOpenPalette={() => setPaletteOpen(true)}
        onStartTour={startTour}
        theme={theme}
        onToggleTheme={toggleTheme}
        activePin={view.crewId === 'all' ? null : { by: view.groupBy, id: view.crewId }}
        onPin={(pin) => update({ groupBy: pin.by, crewId: pin.id })}
      />

      <DirectiveList
        hidden={hideList}
        loading={!ready}
        directives={directives}
        view={view}
        update={update}
        pins={pins}
        onTogglePin={togglePin}
        visible={visible}
        counts={{ ...counts, unseen: unseenAll.length }}
        selectedId={selectedId}
        onSelect={setSelectedId}
        searchRef={searchRef}
        arrivedId={arrivedId}
        leaving={leavingDirective}
        pinned={
          !ready ? (
            // On the tabs that show it.
            (view.status === 'all' || view.status === 'petitioned') && <OvernightSkeleton />
          ) : onUnseen ? (
            <UnseenList
              items={withLeaving(unseen, true)}
              leavingId={leavingRow?.suggestion.id}
              filtered={view.query !== '' || view.crewId !== 'all'}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onClear={() => update({ query: '', crewId: 'all' })}
            />
          ) : (
            (leavingBlock ?? suggestions).length > 0 && (
            <OvernightBlock
              items={leavingBlock ?? blockItems}
              leaving={leavingBlock !== null}
              leavingId={leavingBlock ? null : leavingRow?.suggestion.id}
              nights={REFRESH_NIGHTS}
              runs={MORNING_RUNS}
              collapsed={overnightCollapsed}
              onToggle={() => setOvernightCollapsed((collapsed) => !collapsed)}
              selectedId={selectedId}
              onSelect={setSelectedId}
              theme={theme}
            />
            )
          )
        }
      />

      <section className="mn-detail" ref={detailRef}>
        {!ready ? (
          <DirectiveSkeleton
            id={selectedId}
            drawn={selectedId || view.crewId !== 'all' ? USUAL : OPENS_ON}
            mode={mode}
            toolbar={toolbar}
          />
        ) : selected ? (
          <DirectiveDetail
            directive={selected}
            directives={directives}
            mode={mode}
            decision={decision}
            composerVia={composerVia}
            decided={decided?.directiveId === selected.id ? decided : null}
            flagging={flagging}
            onFlag={(open) => (open ? flag() : setFlagging(false))}
            onSaveFlag={saveFlag}
            onRemoveFlag={removeFlag}
            toolbar={toolbar}
            onAction={(action) => act(action, 'pointer')}
            onSelect={setSelectedId}
            onViewBreaches={() => setBreachesOpen(true)}
            onOpenBreach={openBreach}
          />
        ) : suggested ? (
          <SuggestionDetail
            key={suggested.suggestion.id}
            suggested={suggested}
            directives={directives}
            mode={mode}
            toolbar={toolbar}
            onPetition={() => petition(suggested)}
            onDismiss={() => dismiss(suggested)}
            arrive={retuned}
            onThreshold={(value) => retune(suggested, value)}
            onSelect={setSelectedId}
            onOpenBreach={openBreach}
          />
        ) : (
          <div className="mn-empty">Select a directive</div>
        )}
        {selected && breachesOpen && (
          <BreachesPanel
            key={selected.id}
            directive={selected}
            wide={mode !== 'narrow'}
            searchRef={breachSearchRef}
            onAction={(action) => act(action, 'pointer')}
            onOpenBreach={openBreach}
            onClose={() => setBreachesOpen(false)}
          />
        )}
      </section>

      {owner && breach && (
        <BreachView
          directive={owner}
          breach={breach}
          among={among}
          onOpen={openBreach}
          onStep={stepBreach}
          onAction={(action) => act(action, 'pointer')}
          actions={suggested && <SuggestionButtons onPetition={() => petition(suggested)} onDismiss={() => dismiss(suggested)} />}
          onClose={() => setOpened(null)}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        directives={directives}
        selected={selected}
        onSelect={(id) => {
          update({ status: 'all', query: '' });
          setSelectedId(id);
        }}
        onStatus={(status) => update({ status })}
        onCrew={(crewId) => update({ groupBy: 'crew', crewId })}
        onSort={(sort) => update({ sort })}
        onAction={(action) => act(action, 'key')}
        onFlag={flag}
        onRemoveFlag={removeFlag}
        onQuery={(query) => update({ status: 'all', query })}
        onViewBreaches={() => setBreachesOpen(true)}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartTour={startTour}
      />

      {/* Rendered into <body>, outside the page, which is inert while the tour shows. */}
      {tour.open &&
        createPortal(
          <Tour steps={TOUR_STEPS} index={tour.index} onIndex={tour.go} onDone={tour.finish} lite={tourMode()} />,
          document.body,
        )}
    </div>
  );
}
