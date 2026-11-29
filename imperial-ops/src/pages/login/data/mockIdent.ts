/* A pretend single sign-on, for the loading-screen sign-in (IdentLoading) and "Continue as"
 * (ContinueAs). There is no form: the Imperial ident net already knows who this is,
 * and the app only asks it quietly. The backend (MSAL or the like) replaces this file.
 *
 * Three cases, picked in the address (?case=…) so each one can be looked at:
 *   first      a token has to be fetched: about a second, then the first page's data
 *   returning  a token is cached: answers before the loading screen would even show
 *   fails      the identity provider's session has ended, so someone has to sign in again */

export type IdentCase = 'first' | 'returning' | 'fails';
export const IDENT_CASES: IdentCase[] = ['first', 'returning', 'fails'];

export const USER = { name: 'Admiral Piett', role: 'Directive governor', email: 'piett@imperial.ops', initials: 'AP' };

export class IdentEnded extends Error {}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Ask the identity provider who this is, without showing it. */
export async function silentSignIn(identCase: IdentCase) {
  await wait(identCase === 'returning' ? 120 : identCase === 'fails' ? 1100 : 900);
  if (identCase === 'fails') throw new IdentEnded();
  return USER;
}

/** The first page's data, fetched behind the loading screen so the page under the wave is whole. */
export const prefetch = () => wait(700);

/** The round trip to the identity provider's own sign-in page, and back. */
export const redirectSignIn = () => wait(1200);
