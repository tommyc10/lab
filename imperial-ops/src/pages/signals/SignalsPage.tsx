/* The signals page: the stream of signals as it arrives, and what the directives do to it.
 * This file owns the page's state and wires the pieces together:
 *
 *   Sidebar       navigation (shared with the other pages)
 *   SignalFeed     every signal up to the playhead, newest first: search and the outcome tabs
 *   StreamBar     live or rewound, the preview switch, pause
 *   Tally         the hour in four numbers
 *   Waterline     the chart: one dot per signal, seen above the line, hidden below it
 *   SignalTrace    the picked signal, and what happened to it
 *   DirectivesAtWork   the directives behind the stream
 *   SignalsPalette / Tour   on top when opened
 *
 * The state is small. `playhead` is where the stream is rewound to (null = live), `preview`
 * shows what the petitioned directives would hide, and the rest is what the reader picked: an
 * signal, a tab, a search, a directive. Everything on the page is worked out from the last hour
 * of signals and those few choices.
 *
 * Until that hour lands (hooks/useFetched.ts) the page is its own skeleton: what's known is real
 * (titles, search, tabs, labels), the rest are shapes where the signals' numbers, dots and rows will be. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PaneToggles } from '../../components/PaneToggles';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Word } from '../../components/Skeleton';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { num } from '../../lib/format';
import { navigate } from '../../lib/route';
import { SIGNALS_TOUR } from '../../../tours/signals';
import { Tour } from '../../../tours/Tour';
import { tourMode, useTour } from '../../../tours/useTour';
import { useDirectivesStore } from '../directives/hooks/useDirectivesStore';
import { SignalFeed } from './components/SignalFeed/SignalFeed';
import { SignalTrace, SignalTraceSkeleton } from './components/SignalTrace/SignalTrace';
import { SignalsPalette } from './components/Palette/SignalsPalette';
import { DirectivesAtWork, DirectivesAtWorkSkeleton } from './components/DirectivesAtWork/DirectivesAtWork';
import { StreamBar } from './components/StreamBar/StreamBar';
import { Tally } from './components/Tally/Tally';
import { Waterline, WaterlineSkeleton } from './components/Waterline/Waterline';
import { MINUTE, WINDOW } from './data/mockData';
import { clock, useSignalStream } from './hooks/useSignalStream';
import { directivesAtWork, tally } from './model/stream';
import type { FeedFilter, StreamSignal } from './model/types';
import './SignalsPage.css';

/** The stream before it has answered. */
const NONE: StreamSignal[] = [];

export function SignalsPage() {
  const landed = useFetched('signals');
  const directives = useDirectivesStore((s) => s.directives);
  const { now, signals: hour } = useSignalStream();
  const signals = landed ? hour : NONE;
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [query, setQuery] = useState('');
  const [directiveId, setDirectiveId] = useState<string | null>(null);
  const [focusDirectiveId, setFocusDirectiveId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(false);
  const [hideList, setHideList] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);
  const tour = useTour(SIGNALS_TOUR.length, { auto: false, seenKey: 'mn-signals-tour-seen' });

  const live = playhead === null;
  // The hour keeps sliding while the stream is rewound; a playhead that falls off its start comes with it.
  const cursor = live ? now : Math.max(playhead, now - WINDOW + MINUTE);

  // Everything up to the playhead: what the numbers, the feed and the directives list describe.
  const upTo = useMemo(() => signals.filter((a) => a.at <= cursor), [signals, cursor]);
  const counts = useMemo(() => tally(upTo), [upTo]);
  const atWork = useMemo(() => directivesAtWork(upTo), [upTo]);
  const petitioned = landed ? directives.filter((r) => r.status === 'petitioned').length : 0;
  const scopedDirective = directives.find((r) => r.id === directiveId) ?? null;

  // The feed: narrowed to a directive and the search first, so the tab counts describe what they found.
  const feed = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const found = upTo.filter((a) => {
      if (directiveId && a.directiveId !== directiveId) return false;
      const haystack = `${a.id} ${a.title} ${a.device} ${a.source} ${a.directiveId ?? ''} ${a.directive?.name ?? ''}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
    const tabs: Record<FeedFilter, number> = { all: found.length, hailed: 0, folded: 0, hidden: 0 };
    for (const a of found) tabs[a.outcome]++;
    const shown = (filter === 'all' ? found : found.filter((a) => a.outcome === filter)).reverse(); // newest first
    return { tabs, shown };
  }, [upTo, query, directiveId, filter]);

  // With nothing picked, follow the latest signal that reached an officer: the one worth a look.
  const picked = upTo.find((a) => a.id === selectedId) ?? null;
  const latest = useMemo(() => [...upTo].reverse().find((a) => a.outcome === 'hailed') ?? null, [upTo]);
  const shownSignal = picked ?? latest;

  // A picked signal that slides out of the hour is let go.
  useEffect(() => {
    if (selectedId && !signals.some((a) => a.id === selectedId)) setSelectedId(null);
  }, [signals, selectedId]);

  /** Move the selection up or down the feed. */
  const move = (step: number) => {
    const i = feed.shown.findIndex((a) => a.id === shownSignal?.id);
    const next = feed.shown[Math.min(feed.shown.length - 1, Math.max(0, i + step))];
    if (next) setSelectedId(next.id);
  };

  /** Put the playhead somewhere, or back to live (null). There's nothing to rewind until the stream is here. */
  const rewind = (to: number | null) => landed && setPlayhead(to);

  /** Rewind or advance the playhead by a minute. Stepping past now goes back to live. */
  const step = (minutes: number) => {
    const to = cursor + minutes * MINUTE;
    rewind(to >= clock() ? null : Math.max(to, clock() - WINDOW + MINUTE));
  };

  const toggleLive = () => rewind(live ? clock() : null);
  const togglePreview = () => petitioned > 0 && setPreview((on) => !on);
  const openDirective = (id: string) => navigate(`#/directives/${id}`);

  const startTour = () => {
    if (!landed) return;
    setHideSide(false);
    setHideList(false);
    setPaletteOpen(false);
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
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      ' ': toggleLive,
      p: togglePreview,
      '/': () => searchRef.current?.focus(),
      // Esc lets go, one thing at a time: the picked signal, then the directive, then the rewind.
      Escape: () => (selectedId ? setSelectedId(null) : directiveId ? setDirectiveId(null) : setPlayhead(null)),
      '[': () => setHideSide((hidden) => !hidden),
      ']': () => setHideList((hidden) => !hidden),
      '?': startTour,
    },
  });

  return (
    <div className="mn al" ref={rootRef} inert={tour.open} data-hide-side={hideSide || undefined} data-hide-list={hideList || undefined}>
      <Sidebar
        hidden={hideSide}
        page="signals"
        onOpenPalette={() => setPaletteOpen(true)}
        onStartTour={startTour}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <SignalFeed
        hidden={hideList}
        loading={!landed}
        signals={feed.shown}
        counts={feed.tabs}
        filter={filter}
        onFilter={setFilter}
        query={query}
        onQuery={setQuery}
        directive={scopedDirective}
        onClearDirective={() => setDirectiveId(null)}
        selectedId={shownSignal?.id ?? null}
        onSelect={setSelectedId}
        preview={preview}
        live={live}
        searchRef={searchRef}
      />

      <section className="mn-detail">
        {!landed && (
          <span className="mn-sr" role="status">
            Fetching the last hour of signals…
          </span>
        )}
        <div className="al-scroll">
          <StreamBar
            toolbar={
              <PaneToggles
                hideSide={hideSide}
                hideList={hideList}
                onToggleSide={() => setHideSide((hidden) => !hidden)}
                onToggleList={() => setHideList((hidden) => !hidden)}
                listLabel="Signal list"
              />
            }
            waiting={!landed}
            clock={clock}
            playhead={live ? null : cursor}
            preview={preview}
            petitionedCount={petitioned}
            onPreview={togglePreview}
            onLive={() => rewind(null)}
            onPause={() => rewind(clock())}
          />

          <div className="al-page" aria-busy={!landed}>
            <Tally counts={landed ? counts : null} rewound={!live} />

            {landed ? (
              <Waterline
                signals={signals}
                counts={counts}
                clock={clock}
                playhead={live ? null : cursor}
                preview={preview}
                selectedId={shownSignal?.id ?? null}
                focusDirectiveId={focusDirectiveId ?? directiveId}
                theme={theme}
                onSelect={setSelectedId}
                onScrub={setPlayhead}
              />
            ) : (
              <WaterlineSkeleton clock={clock} />
            )}

            {/* Always here, so switching the preview changes its words and not the page's layout. */}
            <p className="al-verdict" data-tone={preview && counts.wouldHideHailed > 0 ? 'bad' : undefined} aria-live="polite">
              {!preview ? (
                <>
                  Every dot is one signal. The ones above the line were seen by a person; the ones below were hidden by a directive. Press{' '}
                  <kbd>P</kbd> to see what the {landed ? petitioned : <Word w={8} />} petitioned {petitioned === 1 ? 'directive' : 'directives'} would add to that, and drag across the
                  chart to rewind.
                </>
              ) : counts.wouldHide === 0 ? (
                <>The petitioned directives fit nothing in this stretch.</>
              ) : (
                <>
                  <strong>
                    With the petitioned directives on, {num(counts.wouldHide)} more {counts.wouldHide === 1 ? 'signal' : 'signals'} would be hidden.
                  </strong>{' '}
                  {counts.wouldHideHailed > 0 ? (
                    <>
                      {num(counts.wouldHideHailed)} of them opened a breach: those are pages that would stop arriving. They're the red
                      rings.
                    </>
                  ) : (
                    <>None of them opened a breach.</>
                  )}
                </>
              )}
            </p>

            <div className="al-below">
              {landed ? (
                <>
                  <SignalTrace
                    signal={shownSignal}
                    following={!picked}
                    activeDirectives={directives.filter((r) => r.status === 'active').length}
                    onOpenDirective={openDirective}
                  />
                  <DirectivesAtWork
                    rows={atWork}
                    selectedId={directiveId}
                    onFocus={setFocusDirectiveId}
                    onSelect={(id) => setDirectiveId(id === directiveId ? null : id)}
                    onOpenDirective={openDirective}
                  />
                </>
              ) : (
                <>
                  <SignalTraceSkeleton />
                  <DirectivesAtWorkSkeleton />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <SignalsPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        live={live}
        preview={preview}
        onToggleLive={toggleLive}
        onTogglePreview={togglePreview}
        onFilter={setFilter}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onStartTour={startTour}
      />

      {/* Rendered into <body>, outside the page, which is inert while the tour shows. */}
      {tour.open &&
        createPortal(
          <Tour steps={SIGNALS_TOUR} index={tour.index} onIndex={tour.go} onDone={tour.finish} lite={tourMode()} />,
          document.body,
        )}
    </div>
  );
}
