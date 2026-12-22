/* Now: the present in the middle and larger, with what led up to it on the left and what's
 * coming on the right. */

import { page } from '../data';
import { Hello } from '../Hello';

type Line = [id: string, what: string, late?: string];

const BEFORE: Line[] = [
  ['rules', 'Priya turned off the rule for camera dropouts'],
  ['incidents', 'Cooling in hall 2 failed over and recovered in 11 minutes'],
  ['people', 'Priya was given access to cameras'],
];
const NOW: Line[] = [
  ['incidents', 'No incidents are open.'],
  ['alerts', 'Alerts are quiet, with 56 reaching someone in the past hour.'],
  ['maintenance', 'Three jobs are running.', 'The lift 3 repair is late.'],
  ['rules', 'Three suggested rules are waiting to be read.'],
];
const NEXT: Line[] = [
  ['maintenance', 'The power load test finishes at 17:00'],
  ['forecast', 'Thursday evening looks busy: backups and a drill overlap'],
  ['review', 'Storage is on course to be the quarter’s biggest repeat'],
];

function Lines({ title, lines, now }: { title: string; lines: Line[]; now?: boolean }) {
  return (
    <section data-now={now}>
      <h2>{title}</h2>
      {lines.map(([id, what, late]) => (
        <a key={what} href={page(id).href}>
          <span>
            {what}
            {late && <em> {late}</em>}
          </span>
          <small>{page(id).label}</small>
        </a>
      ))}
    </section>
  );
}

export function Now() {
  return (
    <div className="hp-page" data-arrive>
      <Hello />
      <div className="hp-now">
        <Lines title="Since Friday" lines={BEFORE} />
        <Lines title="Now" lines={NOW} now />
        <Lines title="Next" lines={NEXT} />
      </div>
    </div>
  );
}
