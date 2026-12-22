/* Home: a sky that follows the time of day and clouds over when something is wrong. The greeting
 * sits in it, and every page has a card along the bottom with its latest news. Links only. */

import { CLOUDED, GREETING, OUTLOOK, PAGES, type Time } from './data';

export function Home({ time, clouded }: { time: Time; clouded: boolean }) {
  return (
    <div className="hs-page">
      <header className="hs-hello">
        <h1>{GREETING[time]}</h1>
        <p>{clouded ? CLOUDED : OUTLOOK[time]}</p>
      </header>
      <nav className="hs-cards" aria-label="Pages, and what’s new there">
        {PAGES.map(({ id, label, icon: Icon, href, trouble, ...calm }) => {
          const { news, when } = (clouded && trouble) || calm;
          return (
            <a key={id} className="hs-card" data-glass href={href} data-urgent={(clouded && trouble?.urgent) || undefined}>
              <span className="hs-name">
                <Icon size={18} strokeWidth={1.75} aria-hidden />
                {label}
              </span>
              <span className="hs-news">{news}</span>
              <span className="hs-when">{when}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
