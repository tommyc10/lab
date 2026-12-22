import { GREETING, OVERALL, TODAY } from './data';

/** The welcome: one quiet line, the size of a page title or less. */
export function Hello() {
  return (
    <header className="hp-hello">
      <h1>{GREETING}</h1>
      <p>{OVERALL}</p>
      <time>{TODAY}</time>
    </header>
  );
}
