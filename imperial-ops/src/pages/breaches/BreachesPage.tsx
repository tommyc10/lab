/* The breaches page: find any breach and see its whole journey. Was it held by a change
 * refit, silenced by a directive, folded into another, or sent to the Imperial Ops crew to be
 * enriched and delivered? This file owns the page's state and wires the pieces together:
 *
 *   Sidebar          navigation (shared with the other pages)
 *   BreachSearch   the list column: the latest few, and the search that finds any other
 *   the header       the breach, and its verdict in one sentence
 *   Journey          the line of checkpoints, lit as far as it got
 *   Stages           one section per checkpoint it reached, with the evidence
 *   BreachesPalette / Tour   on top when opened
 *
 * The state is small: which breach is picked (it's in the address, so a breach can be
 * linked to), and the search. A journey isn't stored; it's worked out from the breach and
 * the directives as they stand (data/mockData.ts).
 *
 * Waiting looks the same everywhere on the page: it sheens (see mn-skel in styles/ui.css and
 * hooks/useSheen.ts). One band of light crosses the refit and passes over every shape at
 * once, so when the list and the pane wait together they read as one page loading.
 *
 *   the list   on opening, a shape for each of the latest few while they load; during a
 *              search, the rows already there stay, sit back and take the same light
 *   the pane   a picked breach's journey is fetched by its number, and while it's on its
 *              way the pane shows what the list row already knew (the number, title, device, when
 *              it was raised and how it ended), and below it the journey and its sections as
 *              shapes in their own layout (JourneySkeleton, StagesSkeleton): as many sections
 *              as the ending says it reached, so what lands fills the shapes it replaces.
 *              Never the journey's line or dot: a waiting journey must not look like one that
 *              stopped. Only the last pick is ever shown: a journey that arrives after
 *              stepping on is kept for when it's picked again.
 *
 * Opened by a link, both wait, and the list holds its rows until the journey is in too, so
 * the page lands once.
 *
 * The page never loads every breach, because a real feed has far too many: it shows the
 * latest few, and everything else is found by asking. So it has no totals and no tabs with
 * counts, which could only describe whatever happened to be loaded. With nothing picked,
 * the pane is empty and says how to find one. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Server } from 'lucide-react';
import { PaneToggles } from '../../components/PaneToggles';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { NightScene } from '../../components/Halloween/NightScene';
import { useHalloween } from '../../hooks/useHalloween';
import { useTheme } from '../../hooks/useTheme';
import { navigate } from '../../lib/route';
import { BREACHES_TOUR } from '../../../tours/breaches';
import { Tour } from '../../../tours/Tour';
import { tourMode, useTour } from '../../../tours/useTour';
import { startsNarrow } from '../../lib/window';
import { crewById } from '../directives/data/mockData';
import { useDirectivesStore } from '../directives/hooks/useDirectivesStore';
import { BreachSearch } from './components/BreachSearch/BreachSearch';
import { Word, Words } from '../../components/Skeleton';
import { Journey, JourneySkeleton } from './components/Journey/Journey';
import { BreachesPalette } from './components/Palette/BreachesPalette';
import { Stage, StageSkeleton } from './components/Stages/Stages';
import { lifecycles } from './data/mockData';
import { dayAndTime } from './model/lifecycle';
import type { Lifecycle, StationId } from './model/types';
import './BreachesPage.css';

/** How many of the latest breaches are there before anything is asked for. */
const LATEST = 12;
/** How long after the last keystroke the search is sent. */
const SEARCH_WAIT = 220;
/** How long a search's rows take to arrive. Fake, like the data: it stands in for the request,
 * so the waiting state can be seen. */
const FOUND_WAIT = 600;

/** A title's words on their way, in the heading's own size so they wrap as it will on a phone. */
const TITLE = ['3.6em', '5.4em', '2.2em', '4.6em'];

export function BreachesPage({ initialId }: { /** Open on this breach (a link from another page). */ initialId?: string }) {
  const directives = useDirectivesStore((s) => s.directives);
  const lives = useMemo(() => lifecycles(directives), [directives]);
  const [selectedId, setSelectedId] = useState<string | null>(initialId ?? null);
  /** A checkpoint pressed on a journey. Another breach's journey starts from its own end. */
  const [pressed, setPressed] = useState<{ breachId: string; station: StationId } | null>(null);
  const [query, setQuery] = useState('');
  // The latest few. Opened by a link, the linked journey is asked for with them, so the list and
  // the pane land together.
  const listReady = useFetched('breaches');
  // The search that has been answered. It trails what's typed, the way a request does: sent
  // a moment after the last keystroke, then answered. Clearing it goes straight back to the
  // latest few, which are already here.
  const [asked, setAsked] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setAsked(query.trim()), query.trim() ? SEARCH_WAIT + FOUND_WAIT : 0);
    return () => clearTimeout(timer);
  }, [query]);
  // How the breach on screen was opened. The pointer (or a link) plays its journey; the
  // keyboard shows it at once. `replay` counts presses of "play again".
  const [via, setVia] = useState<'pointer' | 'key'>('pointer');
  const [replay, setReplay] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(startsNarrow);
  const [hideList, setHideList] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const halloween = useHalloween();
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);
  const tour = useTour(BREACHES_TOUR.length);

  // The list: the latest few until something is asked for, then whatever the search found.
  // (Here the search runs over the mock data. In the real app it's a request, and `found`
  // is the page of rows and the total that come back.)
  const found = useMemo(() => {
    if (!listReady) return [];
    if (!asked) return lives.slice(0, LATEST);
    const words = asked.toLowerCase().split(/\s+/).filter(Boolean);
    return lives.filter((l) => {
      const haystack = `${l.breach.id} ${l.breach.title} ${l.breach.device} ${l.directive?.id ?? ''} ${l.directive?.name ?? ''} ${crewById(l.crewId).name}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [lives, asked, listReady]);

  // The picked breach's journey. One fetched once shows at once when it's picked again.
  // Without a link, the page opens on the newest breach the crew still has open. Done while rendering,
  // so the first thing drawn with the list already has it.
  if (listReady && selectedId === null) {
    const first = lives.find((l) => l.end === 'enriching') ?? lives[0];
    if (first) setSelectedId(first.breach.id);
  }

  const storyReady = useFetched(selectedId ? `breach/${selectedId}` : null);
  const waiting = selectedId === null ? !listReady : !storyReady;

  // The breach on the page is fetched by its number, so it doesn't have to be in the list.
  // A number that doesn't exist says so.
  const life = waiting ? null : (lives.find((l) => l.breach.id === selectedId) ?? null);
  // What's known before it arrives: its row, if it's in the list (not when it came from a link).
  const known: Pick<Lifecycle, 'breach' | 'end' | 'real' | 'crewId' | 'directive'> | undefined = life ?? found.find((l) => l.breach.id === selectedId);
  const shownId = waiting || life ? selectedId : null;

  // Keep the address in step, without adding a Back step for every J and K.
  useEffect(() => {
    navigate(`#/breaches${shownId ? `/${shownId}` : ''}`, true);
  }, [shownId]);

  // A different breach is a different page: start it from the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [shownId]);

  /** Pick a breach from outside the list (a link in a section, the command menu). */
  const select = (id: string) => {
    setVia('pointer');
    setSelectedId(id);
  };

  /** Move the selection up or down the list. With nothing picked, either way picks the first. */
  const move = (step: number) => {
    const i = found.findIndex((l) => l.breach.id === shownId);
    const next = i < 0 ? found[0] : found[Math.min(found.length - 1, Math.max(0, i + step))];
    if (!next) return;
    setVia('key');
    setSelectedId(next.breach.id);
  };

  /** The checkpoint whose evidence shows: the one pressed, or where the journey ended. */
  const ended = life?.stations.find((s) => s.state === 'stopped' || s.state === 'current');
  const station = (life && pressed?.breachId === life.breach.id ? pressed.station : ended?.id) ?? 'raised';

  const startTour = () => {
    if (!listReady || waiting) return; // nothing to point at yet
    setHideSide(false);
    setHideList(false);
    setPaletteOpen(false);
    scrollRef.current?.scrollTo({ top: 0 });
    tour.start();
  };

  useKeyboardShortcuts({
    tourOpen: tour.open,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((open) => !open),
    keys: {
      j: () => move(1),
      ArrowDown: () => move(1),
      k: () => move(-1),
      ArrowUp: () => move(-1),
      '/': () => searchRef.current?.focus(),
      Escape: () => setQuery(''),
      '[': () => setHideSide((hidden) => !hidden),
      ']': () => setHideList((hidden) => !hidden),
    },
  });

  const crew = known && crewById(known.crewId);
  const tone = !known ? undefined : known.end === 'silenced' && known.real ? 'bad' : known.end === 'enriching' ? 'wait' : known.end === 'delivered' ? 'through' : undefined;

  return (
    <div className="mn ic" ref={rootRef} inert={tour.open} data-hide-side={hideSide || undefined} data-hide-list={hideList || undefined}>
      <Sidebar
        hidden={hideSide}
        page="breaches"
        onOpenPalette={() => setPaletteOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <BreachSearch
        hidden={hideList}
        loading={listReady ? null : { count: LATEST }}
        lives={found}
        asked={asked}
        searching={query.trim() !== asked}
        query={query}
        onQuery={setQuery}
        selectedId={shownId}
        onSelect={(id) => {
          setVia('pointer');
          setSelectedId(id);
        }}
        searchRef={searchRef}
      />

      <section className="mn-detail ic-detail">
        {halloween && !shownId && !waiting && <NightScene variant="ground" />}
        <div className="ic-scroll" ref={scrollRef}>
          <div className="ic-top">
            <PaneToggles
              hideSide={hideSide}
              hideList={hideList}
              onToggleSide={() => setHideSide((hidden) => !hidden)}
              onToggleList={() => setHideList((hidden) => !hidden)}
              listLabel="Breach list"
            />
            {shownId && <span className="mn-mono mn-subtle">{shownId}</span>}
          </div>

          {shownId || waiting ? (
            // A journey that arrives after a pointer pick rises in; from the keyboard it's simply there.
            <article className="ic-page" aria-label={shownId ? `The journey of ${shownId}` : 'The latest breach'} aria-busy={waiting} data-arrive={via === 'pointer' || undefined}>
              <header className="ic-head" data-tour="ic-head">
                <h2 aria-hidden={!known || undefined}>{known ? known.breach.title : <Words widths={TITLE} />}</h2>
                <div className="ic-meta">
                  <Server size={14} />
                  {known ? (
                    <>
                      <span className="mn-mono">{known.breach.device}</span>
                      {crew && (
                        <span className="mn-subtle">
                          · {crew.name} · {crew.unit}
                        </span>
                      )}
                      <span className="ic-sep" />
                      Raised {dayAndTime(new Date(known.breach.openedAt).getTime())}
                    </>
                  ) : (
                    // The device, its crew and when it was raised: three pieces, which wrap as they will.
                    <>
                      <Word w={130} />
                      <Word w={152} />
                      <span className="ic-sep" aria-hidden />
                      <Word w={150} />
                    </>
                  )}
                </div>
                {/* The whole journey, as one sentence. Until it arrives, its words as shapes, and
                    the words a screen reader hears. */}
                {life ? (
                  <p className="ic-verdict" data-tone={tone}>
                    {life.summary}
                  </p>
                ) : (
                  <p className="ic-verdict" data-waiting role="status">
                    <span className="mn-sr">Fetching {shownId ? `the journey of ${shownId}` : 'the latest breach'}…</span>
                    <span aria-hidden>
                      <Words widths={[76, 104, 88, 96, 72, 78]} />
                    </span>
                  </p>
                )}
              </header>

              {!life ? (
                // The journey and its sections as shapes in their own layout. How far it got comes
                // from its ending, when the list row knows it; opened by its number alone, four.
                <>
                  <JourneySkeleton />
                  <StageSkeleton end={known?.end} directive={known ? Boolean(known.directive) : undefined} real={known?.real} />
                </>
              ) : (
                <>
                  {/* `key` gives each breach (and each "play again") a fresh journey, so it plays from the start. */}
                  <Journey
                    key={`${life.breach.id}-${replay}`}
                    life={life}
                    play={via === 'pointer'}
                    picked={station}
                    onPick={(id) => setPressed({ breachId: life.breach.id, station: id })}
                    onReplay={() => {
                      setVia('pointer');
                      setReplay((n) => n + 1);
                    }}
                  />

                  <Stage
                    life={life}
                    station={station}
                    activeDirectives={directives.filter((r) => r.status === 'active').length}
                    onOpenDirective={(id) => navigate(`#/directives/${id}`)}
                    onOpenRefit={(id) => navigate(`#/refits/${id}`)}
                    onOpenBreach={select}
                  />
                </>
              )}
            </article>
          ) : (
            <div className="ic-blank">
              <h2>No breach has that number</h2>
              <p>Check the number, or search for its title or device.</p>
            </div>
          )}
        </div>
      </section>

      <BreachesPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        lives={found}
        onSelect={select}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartTour={startTour}
      />

      {/* Rendered into <body>, outside the page, which is inert while the tour shows. */}
      {tour.open &&
        createPortal(<Tour steps={BREACHES_TOUR} index={tour.index} onIndex={tour.go} onDone={tour.finish} lite={tourMode()} />, document.body)}
    </div>
  );
}
