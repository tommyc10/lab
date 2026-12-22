/* Threads: by subject, not by page. Storage, lifts and so on each run left to right from last
 * week to what's next, so one story that touches several pages reads as one story. */

import { page } from '../data';
import { Hello } from '../Hello';

interface Moment {
  id: string;
  what: string;
  late?: boolean;
}
const TIMES = ['Last week', 'Weekend', 'Today', 'Next'] as const;

const THREADS: { name: string; at: [Moment[], Moment[], Moment[], Moment[]] }[] = [
  {
    name: 'Storage',
    at: [
      [{ id: 'incidents', what: 'Lost a disk, replaced the same day' }],
      [{ id: 'review', what: 'Still the most repeat work this quarter' }],
      [
        { id: 'alerts', what: 'Warnings picked up, then settled' },
        { id: 'rules', what: 'A rule was suggested for warm\u2011up warnings' },
      ],
      [{ id: 'forecast', what: 'Likely to alert again within a week' }],
    ],
  },
  {
    name: 'Lifts',
    at: [[{ id: 'review', what: 'Tickets have halved since June' }], [], [{ id: 'maintenance', what: 'The lift 3 door repair is late', late: true }], []],
  },
  {
    name: 'Network',
    at: [
      [{ id: 'rules', what: 'Marcus approved a rule for short drops' }],
      [],
      [{ id: 'alerts', what: 'Short drops at the north site, all silenced' }],
      [{ id: 'maintenance', what: 'Firmware finishes at the north site' }],
    ],
  },
  {
    name: 'Power and cooling',
    at: [
      [],
      [{ id: 'incidents', what: 'Hall 2 failed over, back in 11 minutes' }],
      [{ id: 'maintenance', what: 'A load test is running until 17:00' }],
      [{ id: 'forecast', what: 'Thursday’s drill overlaps with backups' }],
    ],
  },
  {
    name: 'Cameras',
    at: [[{ id: 'people', what: 'Priya was given access' }], [{ id: 'rules', what: 'Priya turned off the rule for dropouts' }], [], []],
  },
];

export function Threads() {
  return (
    <div className="hp-page" data-arrive>
      <Hello />
      <table className="hp-threads">
        <thead>
          <tr>
            <td />
            {TIMES.map((t) => (
              <th key={t} scope="col" data-now={t === 'Today' || undefined}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {THREADS.map((t) => (
            <tr key={t.name}>
              <th scope="row">{t.name}</th>
              {t.at.map((moments, i) => (
                <td key={TIMES[i]} data-now={TIMES[i] === 'Today' || undefined}>
                  {moments.map((m) => (
                    <a key={m.what} href={page(m.id).href}>
                      <span data-late={m.late}>{m.what}</span>
                      <small>{page(m.id).label}</small>
                    </a>
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
