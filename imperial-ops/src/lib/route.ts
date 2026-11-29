/* Which page is showing. The address after the # says so:
 *
 *   #/                       the bridge (also what any address it doesn't know opens)
 *   #/login                  "Continue as", where signing out lands (see pages/login/SignInPage)
 *   #/login/form             …another account, with an email and password
 *   #/login/ident?to=#/directives   …the loading screen on its own, then on to Directives
 *   (Any page opened with no session shows the loading screen first: see App.)
 *   #/directives                  the directive list
 *   #/directives/DIR-0428         …opened on one directive
 *   #/directives?crew=crew.reactor   …filtered to one crew (a pinned crew in the sidebar)
 *   #/debrief               the look back: dispatches, root causes, the patterns that repeat
 *   #/debrief/holonet/26    …one system, 26 completed weeks
 *   #/debrief/all/26/PAT-04 …ringing one pattern (a prediction on the projection links here)
 *   #/projection               the look ahead, built from the debrief's patterns
 *   #/projection/holonet/26/8  …one system, 26 weeks back, 8 ahead
 *   #/projection/all/26/4/PAT-04  …ringing one pattern's prediction
 *   #/outlook/…              an older address, when the two were one page: opens the same view
 *   #/signals                 the signal stream
 *   #/refits                the refits
 *   #/refits/RFT-2398       …opened on one window
 *   #/breaches              every breach's journey
 *   #/breaches/BRC-41201    …opened on one breach
 *   #/clearance                 who's been let in, and what each of them can see
 *   #/clearance/ozzel           …opened on one person
 *   #/clearance/summon          …on a new summons
 *
 * These pages don't need a router library. In the real app, swap this for the router's
 * own hooks; the pages only ever see `parts`. */

import { useEffect, useState } from 'react';

export type PageId = 'bridge' | 'login' | 'directives' | 'debrief' | 'projection' | 'signals' | 'refits' | 'breaches' | 'clearance';

const PAGES: PageId[] = ['login', 'directives', 'debrief', 'projection', 'signals', 'refits', 'breaches', 'clearance'];

export interface Route {
  page: PageId;
  /** Whatever follows the page in the address, e.g. ['holonet', '12']. */
  parts: string[];
  /** Whatever follows a ?, e.g. crew=crew.reactor. */
  query: URLSearchParams;
}

export function parse(hash: string): Route {
  const [path = '', search = ''] = hash.replace(/^#\/?/, '').split('?');
  const query = new URLSearchParams(search);
  const [page, ...parts] = path.split('/').filter(Boolean);
  // The debrief and projection were briefly one page at #/outlook/<view>/…; those links still land.
  if (page === 'outlook') return parts[0] === 'projection' ? { page: 'projection', parts: parts.slice(1), query } : { page: 'debrief', parts: parts[0] === 'debrief' ? parts.slice(1) : parts, query };
  return { page: PAGES.find((known) => known === page) ?? 'bridge', parts, query };
}

/** G, then a letter, goes to a page from anywhere (see useKeyboardShortcuts). The sidebar
 *  shows each pair in its item's tooltip. */
export const GO: Record<string, { page: PageId; to: string }> = {
  h: { page: 'bridge', to: '#/' }, // H for helm
  b: { page: 'breaches', to: '#/breaches' },
  s: { page: 'signals', to: '#/signals' },
  f: { page: 'refits', to: '#/refits' },
  d: { page: 'directives', to: '#/directives' },
  e: { page: 'debrief', to: '#/debrief' },
  p: { page: 'projection', to: '#/projection' },
  c: { page: 'clearance', to: '#/clearance' },
};

/** The key that goes to a page after G, e.g. "B" for Breaches. */
export const goKey = (page: PageId) => Object.keys(GO).find((k) => GO[k]!.page === page)?.toUpperCase();

/** Go to another page. `replace` rewrites the address without adding a step to Back
 *  (and without re-rendering), for a page keeping its own filters in the address. */
export function navigate(to: string, replace = false) {
  if (replace) history.replaceState(null, '', to);
  else window.location.hash = to;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
