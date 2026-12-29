/* The app: whichever page the address asks for (see lib/route.ts), plus the toast
 * container (sonner) that decision toasts appear in.
 *
 * Pages sit in one grid cell (mn-stage), with the sign-in page in a layer of its own above
 * them, so a sign-in can hand off to the app with a wave (components/Wave). Opened with no
 * session, the app shows the loading screen (IdentLoading) in that layer instead, and the
 * page asked for (the Bridge by default) mounts under it once the Imperial ident net has answered.
 * Both of those fetch the page they open, so it's whole when the wave carries you in. */

import { useEffect, useRef } from 'react';
import { Toaster } from 'sonner';
import { navigate, parse, useRoute, type PageId, type Route } from './lib/route';
import { ClearancePage } from './pages/clearance/ClearancePage';
import { SignalsPage } from './pages/signals/SignalsPage';
import { RefitsPage } from './pages/refits/RefitsPage';
import { ProjectionPage } from './pages/projection/ProjectionPage';
import { DebriefPage } from './pages/debrief/DebriefPage';
import { BridgePage } from './pages/bridge/BridgePage';
import { SignInPage } from './pages/login/SignInPage';
import { IdentLoading } from './pages/login/IdentLoading';
import { USER } from './pages/login/data/mockIdent';
import { startSession, useSession } from './lib/session';
import { BreachesPage } from './pages/breaches/BreachesPage';
import { DirectivesPage } from './pages/directives/DirectivesPage';
import { GlassDrop } from './components/GlassDrop/GlassDrop';
import { useHandoff } from './components/Wave/useHandoff';
import { HalloweenCard, useHalloweenCard } from './components/Halloween/HalloweenCard';
import { Shortcuts } from './components/Shortcuts/Shortcuts';
import { Haunting } from './components/Halloween/Haunting';
import { land, type Fetch } from './hooks/useFetched';
import { useHalloween } from './hooks/useHalloween';
import { pinFromParam } from './pages/directives/hooks/usePinnedCrews';

const TITLE: Record<PageId, string> = { bridge: 'Bridge', login: 'Sign in', directives: 'Directives', debrief: 'Debrief', projection: 'Projections', signals: 'Signals', refits: 'Refits', breaches: 'Breaches', clearance: 'Clearance' };

/** What an address fetches: the sidebar's counts, the page's own (the Bridge has none), and a linked
 *  breach's journey. */
const fetches = ({ page, parts }: Pick<Route, 'page' | 'parts'>): Fetch[] => [
  'counts',
  ...(page === 'bridge' || page === 'login' ? [] : [page]),
  ...(page === 'breaches' && parts[0] ? [`breach/${parts[0]}` as const] : []),
];

export function App() {
  const route = useRoute();
  const halloweenCard = useHalloweenCard();
  const halloween = useHalloween();
  useEffect(() => {
    document.title = `${TITLE[route.page]} · Imperial Ops`;
  }, [route.page]);
  const session = useSession();
  const signIn = route.page === 'login';
  // Opened with no session: the loading screen, over a page that isn't mounted yet.
  const booting = !signIn && !session;
  // What the sign-in layer shows: a sign-in page's own address (which variant, and where it
  // goes after: ?to=#/directives, or the Bridge), or null for the loading screen. Kept while the wave
  // runs, because the wave pictures the layer after the address and session have moved on,
  // and it must picture what was showing.
  const signInRoute = useRef<typeof route | null>(route);
  if (signIn) signInRoute.current = route;
  else if (booting) signInRoute.current = null;
  const signInTo = signInRoute.current?.query.get('to') || '#/';
  const inApp = !signIn && session;
  // Whether a page has been shown since the app was opened or signed in to. Home starts with its
  // sidebar collapsed only when it's the first.
  const pageShown = useRef(false);
  useEffect(() => {
    pageShown.current = inApp;
  }, [inApp]);
  const handoff = useHandoff(inApp);
  /** Signed in. `from` is where the wave leaves from; none when a cached token answered at once,
   *  before anything was fetched, so the page shows its skeleton as it does on a reload. */
  const signedIn = (from: HTMLElement | null, to?: string) => {
    if (from) land(...fetches(to ? parse(to) : route));
    startSession(USER.email);
    if (from) handoff.start(from);
    if (to) navigate(to);
  };
  // Over the app, not the sign-in page, and not while the wave is still carrying one into the other.
  const overApp = inApp && !handoff.active;
  return (
    <div className="mn mn-app">
      {overApp && halloweenCard.shown && <HalloweenCard onDismiss={halloweenCard.dismiss} />}
      <div className="mn-stage" ref={handoff.stage} data-handoff={handoff.active || undefined}>
        {inApp && (
          <div className="mn-stage-layer" ref={handoff.to}>
            {route.page === 'bridge' ? (
              <BridgePage startCollapsed={!pageShown.current} />
            ) : route.page === 'breaches' ? (
              // The key gives a link to another breach a fresh page, opened on that breach.
              <BreachesPage key={route.parts[0] ?? ''} initialId={route.parts[0]} />
            ) : route.page === 'signals' ? (
              <SignalsPage />
            ) : route.page === 'clearance' ? (
              <ClearancePage initialId={route.parts[0]} />
            ) : route.page === 'refits' ? (
              <RefitsPage initialId={route.parts[0]} />
            ) : route.page === 'debrief' ? (
              // The key gives a link from the projection a fresh page, ringing the pattern it names.
              <DebriefPage key={route.parts.join('/')} systemId={route.parts[0]} weeks={route.parts[1]} focus={route.parts[2]} />
            ) : route.page === 'projection' ? (
              <ProjectionPage key={route.parts.join('/')} systemId={route.parts[0]} weeks={route.parts[1]} horizon={route.parts[2]} focus={route.parts[3]} />
            ) : (
              // The key gives a link to another directive a fresh page, opened on that directive.
              <DirectivesPage key={`${route.parts[0] ?? ''}?${route.query}`} initialDirectiveId={route.parts[0]} initialCrew={pinFromParam(route.query.get('crew'))} />
            )}
          </div>
        )}
        {(signIn || booting || handoff.active) && (
          <div className="mn-stage-layer" ref={handoff.from}>
            {signInRoute.current ? (
              <SignInPage
                variant={signInRoute.current.parts[0]}
                query={signInRoute.current.query}
                toTitle={TITLE[parse(signInTo).page]}
                onSignedIn={(from) => signedIn(from, signInTo)}
              />
            ) : (
              // Already at the page asked for: it mounts under the screen once signed in.
              <IdentLoading identCase="first" toTitle={TITLE[route.page]} onSignedIn={(from) => signedIn(from)} />
            )}
          </div>
        )}
      </div>
      {halloween && <Haunting />}
      <GlassDrop />
      <Shortcuts page={route.page} titles={TITLE} />
      <Toaster position="bottom-right" theme="dark" />
    </div>
  );
}
