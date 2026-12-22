/* Throwaway sample data in plain words, so the layouts are judged without the theme.
 * Links go to the page in the app that holds the matching thing. */

export const GREETING = 'Good afternoon, Alex.';
export const TODAY = 'Monday 28 September';
/** The whole weekend in a line. */
export const OVERALL = 'It’s been quiet since Friday.';

export interface Happened {
  when: string;
  what: string;
}

export interface Page {
  id: string;
  label: string;
  /** The key that opens it from here. */
  key: string;
  href: string;
  /** How that page is, in a word or two. */
  short: string;
  /** How that page is, in a sentence. */
  summary: string;
  /** The part of it worth noticing, if there is one. */
  flag?: string;
  /** Newest first. */
  recent: Happened[];
}

export const PAGES: Page[] = [
  {
    id: 'incidents', label: 'Incidents', key: 'I', href: '#/breaches',
    short: 'None open',
    summary: 'Nothing open. The last one closed on Sunday.',
    recent: [
      { when: 'Sun 03:14', what: 'Cooling in hall 2 failed over and recovered in 11 minutes' },
      { when: 'Fri 16:02', what: 'Sign-ins failed after a certificate change, fixed in 40 minutes' },
      { when: 'Thu 09:30', what: 'Storage lost a disk, replaced the same day' },
    ],
  },
  {
    id: 'alerts', label: 'Alerts', key: 'A', href: '#/signals',
    short: 'Quiet',
    summary: '699 in the past hour, and 56 reached someone.',
    recent: [
      { when: '14:05', what: 'Storage warnings picked up, then settled' },
      { when: '11:40', what: 'Short network drops at the north site, all silenced' },
      { when: '08:10', what: 'The quietest morning in two weeks' },
    ],
  },
  {
    id: 'maintenance', label: 'Maintenance', key: 'M', href: '#/refits',
    short: 'One late',
    summary: 'Three jobs running.',
    flag: 'The lift 3 repair is late.',
    recent: [
      { when: '13:30', what: 'Network firmware started at the north site' },
      { when: '12:59', what: 'The lift 3 door repair ran past its end' },
      { when: '11:00', what: 'The power load test started, due to finish at 17:00' },
    ],
  },
  {
    id: 'rules', label: 'Rules', key: 'R', href: '#/directives',
    short: 'Three new',
    summary: 'Three suggestions are waiting for someone to read them.',
    recent: [
      { when: '09:12', what: 'A rule was suggested for storage warm‑up warnings' },
      { when: 'Sat 18:30', what: 'Priya turned off the rule for camera dropouts' },
      { when: 'Fri 15:20', what: 'Marcus approved the rule for short network drops' },
    ],
  },
  {
    id: 'review', label: 'Review', key: 'V', href: '#/debrief',
    short: 'Up to date',
    summary: 'Storage caused the most repeat work this quarter.',
    recent: [
      { when: '06:41', what: 'The review was refreshed with the weekend’s tickets' },
      { when: 'Fri 17:00', what: 'Lift tickets have halved since June' },
      { when: 'Wed 10:15', what: 'A new repeat pattern was found in door faults' },
    ],
  },
  {
    id: 'forecast', label: 'Forecast', key: 'F', href: '#/projection',
    short: 'Busy Thursday',
    summary: 'Thursday evening looks busy. The rest of the week is light.',
    recent: [
      { when: '06:41', what: 'Thursday moved up: backups and a drill now overlap' },
      { when: 'Sun 06:40', what: 'Storage is likely to alert again within a week' },
      { when: 'Fri 06:41', what: 'Last week came in close to what was expected' },
    ],
  },
  {
    id: 'people', label: 'People', key: 'P', href: '#/clearance',
    short: 'One invite',
    summary: '15 people have access. One invite is unanswered.',
    recent: [
      { when: 'Fri 11:20', what: 'Priya was given access to cameras' },
      { when: 'Thu 14:45', what: 'An invite went to Jonas, not accepted yet' },
      { when: 'Mon 21', what: 'Marcus moved from Network to Platform' },
    ],
  },
];

export const page = (id: string) => PAGES.find((p) => p.id === id)!;
export const open = (p: Page) => (location.hash = p.href);
/** Every page's letter opens it. */
export const PAGE_KEYS = Object.fromEntries(PAGES.map((p) => [p.key.toLowerCase(), () => open(p)]));
