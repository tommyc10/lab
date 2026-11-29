/* Sorting refits into categories, so the ones that belong together can be seen together.
 *
 * What a category is depends on the data. Where most refits have a crew, it's
 * the crew. Where they don't (the shipyard schedule rarely fills that in), it's the family of
 * device the refit covers, read off the pattern its devices are written with: `ds-battery-*` and
 * `ds-battery-07` are both `ds-battery`. */

import type { Refit } from './types';
import { UNASSIGNED, crewOf, statusOf } from './refits';

export interface Category {
  key: string;
  label: string;
  /** A second line, where there is one (a crew's unit). */
  sub?: string;
  /** The label is a device pattern, so it's set in mono. */
  mono: boolean;
}

export interface Categories {
  /** Every category, biggest first. */
  list: Category[];
  of: (w: Refit) => Category;
  /** What the categories are, for a heading: "crew" or "device family". */
  noun: string;
}

export function categorise(all: Refit[]): Categories {
  const byCrew = all.filter((w) => crewOf(w.crewId).id !== UNASSIGNED).length >= all.length / 2;
  const family = (devices: string) => devices.split('-').filter((part) => part && part !== '*').slice(0, 2).join('-') || devices;
  const keyOf = (w: Refit) => (byCrew ? crewOf(w.crewId).id : family(w.devices));
  const make = (key: string): Category => (byCrew ? { key, label: crewOf(key).name, sub: crewOf(key).unit, mono: false } : { key, label: `${key}-*`, mono: true });

  const sizes = new Map<string, number>();
  for (const w of all) sizes.set(keyOf(w), (sizes.get(keyOf(w)) ?? 0) + 1);
  // Biggest first; the name settles a tie, so the order never shuffles.
  const keys = [...sizes.keys()].sort((a, b) => sizes.get(b)! - sizes.get(a)! || a.localeCompare(b));
  const byKey = new Map(keys.map((key) => [key, make(key)]));
  return { list: [...byKey.values()], of: (w) => byKey.get(keyOf(w))!, noun: byCrew ? 'crew' : 'device family' };
}

/** A category with its refits, counted. */
export interface Crew {
  category: Category;
  refits: Refit[];
  late: number;
  inPlace: number;
  upcoming: number;
}

/** Every category together, as the first entry in the list. */
export const EVERY: Category = { key: '*', label: 'Every refit', mono: false };

/** The refits sorted into their categories and counted. "Every refit" leads when there's more than one. */
export function crewsOf(refits: Refit[], now: number, categories: Categories): Crew[] {
  const summary = (category: Category, own: Refit[]): Crew => {
    const count = (status: string) => own.filter((w) => statusOf(w, now) === status).length;
    return { category, refits: own, late: count('overrunning'), inPlace: count('overrunning') + count('active'), upcoming: count('upcoming') };
  };
  const each = categories.list
    .map((category) => summary(category, refits.filter((w) => categories.of(w).key === category.key)))
    .filter((crew) => crew.refits.length)
    // What needs a look first: the ones with late refits, then the busiest.
    .sort((a, b) => b.late - a.late || b.inPlace - a.inPlace || b.refits.length - a.refits.length);
  return each.length > 1 ? [summary(EVERY, refits), ...each] : each;
}

/** The picked category if the search has left it. Otherwise the first real one: the one that most needs a look. */
export const crewFor = (crews: Crew[], picked: string | null) =>
  crews.find((g) => g.category.key === picked) ?? crews.find((g) => g.category !== EVERY) ?? crews[0];
