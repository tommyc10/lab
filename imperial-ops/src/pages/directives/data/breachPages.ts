/* A pretend request for one page of breaches. The rows are already here (allBreaches); this is
 * only the wait for them, and the ways it can go wrong. The backend replaces this file: usePageTurn
 * only sees `fetchPage` resolve, or throw.
 *
 * What has arrived is kept for the life of the app, as a query cache would, so going back to a
 * page is instant. To see a page fail, put `?breaches=fail` in the address before the `#`: the
 * first try at each page fails, and trying again works. */

import { FETCH_WAIT } from '../../../hooks/useFetched';

const kept = new Set<string>();
const failed = new Set<string>();
const failsFirst = new URLSearchParams(window.location.search).get('breaches') === 'fail';

/** `list` names the list and how it's filtered, so each has pages of its own. */
export async function fetchPage(list: string, page: number): Promise<void> {
  const key = `${list}/${page}`;
  if (page === 0 || kept.has(key)) return; // the first page comes with the list
  await new Promise((done) => setTimeout(done, FETCH_WAIT));
  if (!navigator.onLine || (failsFirst && !failed.has(key))) {
    failed.add(key);
    throw new Error('offline');
  }
  kept.add(key);
}
