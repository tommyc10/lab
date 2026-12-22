/* Front page: laid out like a newspaper. The thing most worth knowing leads, the next three sit
 * around it with their latest, and the rest are briefs. How much room a page gets depends on its news. */

import { page } from '../data';
import { Hello } from '../Hello';

interface Story {
  id: string;
  head: string;
  body: string;
}

const LEAD: Story = {
  id: 'maintenance',
  head: 'The lift 3 repair is running late',
  body: 'It was due to finish at 12:59. The other two jobs, network firmware at the north site and the power load test, are on time.',
};
const SECOND: Story[] = [
  { id: 'rules', head: 'Three new rules have been suggested', body: 'The latest would quieten storage warnings while it warms up. Nobody has read them yet.' },
  { id: 'forecast', head: 'Thursday evening looks busy', body: 'Backups and a drill now overlap. The rest of the week is light.' },
];
const BRIEFS: Story[] = [
  { id: 'incidents', head: 'No open incidents', body: 'The last one closed on Sunday.' },
  { id: 'alerts', head: 'The quietest morning in two weeks', body: 'Storage picked up at 14:05, then settled.' },
  { id: 'review', head: 'Lift tickets have halved since June', body: 'Storage now causes the most repeat work.' },
  { id: 'people', head: 'Priya can now see cameras', body: 'Jonas hasn’t accepted an invite yet.' },
];

function Article({ story, recent }: { story: Story; recent?: boolean }) {
  const p = page(story.id);
  return (
    <a className="hp-story" href={p.href}>
      <h2>{story.head}</h2>
      <p>{story.body}</p>
      {recent && (
        <ol>
          {p.recent.map((r) => (
            <li key={r.what}>
              <time>{r.when}</time>
              <span>{r.what}</span>
            </li>
          ))}
        </ol>
      )}
      <span className="hp-from">{p.label}</span>
    </a>
  );
}

export function FrontPage() {
  return (
    <div className="hp-page" data-arrive>
      <Hello />
      <div className="hp-front">
        <div data-lead>
          <Article story={LEAD} recent />
          <Article story={SECOND[1]!} recent />
        </div>
        <div data-second>
          <Article story={SECOND[0]!} recent />
          <Article story={BRIEFS[1]!} recent />
        </div>
        <div data-briefs>
          {[BRIEFS[0]!, BRIEFS[2]!, BRIEFS[3]!].map((s) => (
            <Article key={s.id} story={s} />
          ))}
        </div>
      </div>
    </div>
  );
}
