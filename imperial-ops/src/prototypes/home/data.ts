/* Throwaway sample data in plain words. Links go to the matching page in the app. */

import { Activity, CalendarClock, History, ListFilter, Siren, TrendingUp, Users, type LucideIcon } from 'lucide-react';

export const TIMES = ['Morning', 'Afternoon', 'Evening', 'Night'] as const;
export type Time = (typeof TIMES)[number];

export function timeNow(hour = new Date().getHours()): Time {
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

export const GREETING: Record<Time, string> = {
  Morning: 'Good morning, Alex',
  Afternoon: 'Good afternoon, Alex',
  Evening: 'Good evening, Alex',
  Night: 'Still up, Alex?',
};

/** The sky in words, so it's never the only way to know. */
export const OUTLOOK: Record<Time, string> = {
  Morning: 'A clear start to the day.',
  Afternoon: 'Clear skies so far today.',
  Evening: 'It’s been a quiet one.',
  Night: 'A calm night so far.',
};
export const CLOUDED = 'Storage is down at the north site. Priya is on it.';

export interface Page {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  /** What's been going on there, in a sentence. */
  news: string;
  when: string;
  /** What it says instead when something is wrong. */
  trouble?: { news: string; when: string; urgent?: boolean };
}

export const PAGES: Page[] = [
  {
    id: 'incidents', label: 'Incidents', icon: Siren, href: '#/breaches',
    news: 'Nothing open. The last one was sorted in 11 minutes.', when: 'Sunday',
    trouble: { news: 'Storage is down at the north site. Priya is on it.', when: '4 minutes ago', urgent: true },
  },
  {
    id: 'alerts', label: 'Alerts', icon: Activity, href: '#/signals',
    news: 'Quiet. Most of today’s were silenced for you.', when: 'Just now',
    trouble: { news: 'Busier than usual, nearly all of it from storage.', when: 'Just now' },
  },
  { id: 'maintenance', label: 'Maintenance', icon: CalendarClock, href: '#/refits', news: 'Three jobs under way, all going to plan.', when: 'An hour ago' },
  { id: 'rules', label: 'Rules', icon: ListFilter, href: '#/directives', news: 'Three new suggestions, for when you have a minute.', when: 'Today' },
  { id: 'review', label: 'Review', icon: History, href: '#/debrief', news: 'Lift tickets have halved since June.', when: 'Today' },
  { id: 'forecast', label: 'Forecast', icon: TrendingUp, href: '#/projection', news: 'A light week, apart from Thursday evening.', when: 'Today' },
  { id: 'people', label: 'People', icon: Users, href: '#/clearance', news: 'Priya can now see the cameras.', when: 'Friday' },
];
