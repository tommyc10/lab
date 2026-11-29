/* Finding directives: the status tabs, search, sort, and the sidebar's crews with their counts. */

import { CREWS, DIVISIONS, crewById, divisionById } from '../data/mockData';
import { SOURCE_LABEL } from './labels';
import type { Directive, DirectiveStatus } from './types';

/** A directive status, every directive, or the overnight suggestions nobody decided on in time (not directives). */
export type StatusFilter = 'all' | DirectiveStatus | 'unseen';
export type SortKey = 'confidence' | 'purity' | 'breaches' | 'updated' | 'name';
export type SortDir = 'asc' | 'desc';
/** What the sidebar lists and filters by. */
export type GroupBy = 'crew' | 'division';

/** What the user has chosen in the list: tab, search text, crew and sort. */
export interface ViewState {
  status: StatusFilter;
  query: string;
  groupBy: GroupBy;
  /** A crew or a division, whichever `groupBy` says. */
  crewId: string | 'all';
  sort: SortKey;
  dir: SortDir;
}

export const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'petitioned', label: 'Petitioned' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
  { key: 'unseen', label: 'Unseen' },
];

export const SORT_LABEL: Record<SortKey, string> = {
  confidence: 'Confidence',
  purity: 'Purity',
  breaches: 'Breaches',
  updated: 'Last change',
  name: 'Name',
};

export const SORT_KEYS = Object.keys(SORT_LABEL) as SortKey[];

export const CREW_BY_LABEL: Record<GroupBy, { tab: string; heading: string; one: string }> = {
  crew: { tab: 'Crew', heading: 'Crews', one: 'a crew' },
  division: { tab: 'Division', heading: 'Divisions', one: 'a division' },
};

export const CREW_BYS = Object.keys(CREW_BY_LABEL) as GroupBy[];

/** The id of the crew a directive falls under, in the sidebar's current grouping. */
export const groupKey = (directive: Directive, by: GroupBy) =>
  by === 'division' ? crewById(directive.crewId).divisionId : directive.crewId;

/** The name of that crew, for the directive's row. */
export const crewName = (directive: Directive, by: GroupBy) =>
  by === 'division' ? divisionById(groupKey(directive, by)).name : crewById(directive.crewId).name;

/** A crew's name, given which kind of crew its id belongs to. */
export const groupLabel = (by: GroupBy, id: string) => (by === 'division' ? divisionById(id) : crewById(id)).name;

/** The name of the crew the list is filtered to. */
export const scopeName = ({ groupBy, crewId }: ViewState) => (crewId === 'all' ? 'All crews' : groupLabel(groupBy, crewId));

/** Every word of the query must appear somewhere: ID, name, crew, division, source or
 *  conditions. A directive on a window also answers to "scheduled", and one with a not-chatter note to
 *  "not chatter" and the note's words. */
export function matches(directive: Directive, query: string) {
  if (!query) return true;
  const g = crewById(directive.crewId);
  const haystack = [
    directive.id,
    directive.name,
    g.name,
    g.unit,
    divisionById(g.divisionId).name,
    SOURCE_LABEL[directive.source],
    directive.sourceDetail,
    ...directive.evidence.conditions.map((c) => `${c.field} ${c.value}`),
    directive.window ? 'scheduled window' : '',
    directive.flag ? `not chatter flagged ${directive.flag.note}` : '',
  ]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function sortDirectives(directives: Directive[], key: SortKey, dir: SortDir) {
  const m = dir === 'asc' ? 1 : -1;
  return [...directives].sort((a, b) => {
    switch (key) {
      case 'confidence':
        return (a.confidence - b.confidence) * m;
      case 'purity':
        return (a.purity - b.purity) * m;
      case 'breaches':
        return (a.breachCount - b.breachCount) * m;
      case 'updated':
        return a.updatedAt.localeCompare(b.updatedAt) * m;
      case 'name':
        return a.name.localeCompare(b.name) * m;
    }
  });
}

/** Each crew with how many directives it has, and how many are waiting for a decision.
 * `search` is the text the sidebar's search box matches against. */
export function crewCounts(directives: Directive[], by: GroupBy) {
  const crews =
    by === 'division'
      ? DIVISIONS.map((s) => ({
          id: s.id,
          name: s.name,
          // A division is also found by the crews inside it.
          search: [s.name, ...CREWS.filter((g) => g.divisionId === s.id).map((g) => g.name)].join(' '),
        }))
      : CREWS.map((g) => ({ id: g.id, name: g.name, search: `${g.name} ${g.unit}` }));
  return crews.map((crew) => {
    const inCrew = directives.filter((r) => groupKey(r, by) === crew.id);
    return { crew, total: inCrew.length, petitioned: inCrew.filter((r) => r.status === 'petitioned').length };
  });
}

/** The crews in the order the picker lists them: those waiting on a decision first, then the busiest. */
export function rankedCrews(directives: Directive[], by: GroupBy) {
  return crewCounts(directives, by).sort(
    (a, b) => Number(b.petitioned > 0) - Number(a.petitioned > 0) || b.total - a.total || a.crew.name.localeCompare(b.crew.name),
  );
}
