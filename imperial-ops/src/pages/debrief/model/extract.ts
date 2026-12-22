/* A historical extract: a replay someone ran in the past, kept as it was. Its aggregate is the
 * same replay() over its own dates, with the directives as they stood on the day it ran and the
 * refits sanctioned then. Its diagnostics say how much of that run can be trusted: what the
 * dispatch store gave it, which fields the directives read were there, and when the calendar wasn't. */

import { type Extract, REFITS, directivesFrom, source } from '../data/replayData';
import type { Directive } from '../../directives/model/types';
import { type Gap, type Replay, deviceMatches, replay } from './replay';

export interface FieldCoverage {
  directiveId: string;
  field: string;
  /** Dispatches the directive reads (its system, devices and causes). */
  read: number;
  /** Of those, the ones that had the field. */
  recorded: number;
  since: number;
}

export interface DirectiveChange {
  id: string;
  name: string;
  then: Directive['status'];
  now: Directive['status'];
}

export interface Diagnostics {
  rows: { read: number; duplicates: number; noDevice: number; kept: number };
  fields: FieldCoverage[];
  /** Gaps inside the extract's dates, clipped to them. */
  gaps: Gap[];
  /** Share of the extract's time the change calendar was there, 0 to 1. */
  calendarShare: number;
  /** Directives whose status has moved since the extract ran. */
  changed: DirectiveChange[];
  /** Refits sanctioned since, which the extract doesn't know about. */
  newRefits: { id: string; name: string }[];
}

export interface ExtractReport {
  extract: Extract;
  replay: Replay;
  diagnostics: Diagnostics;
}

type Store = Pick<Directive, 'id' | 'name' | 'status'>[];

/** What the extract replayed: the directives as they stood that day, the refits sanctioned then. */
export const extractSource = (extract: Extract, store: Store) => source(directivesFrom(store, extract.statusThen), REFITS.filter((w) => extract.refitIds.includes(w.id)), extract.gaps);

export function runExtract(extract: Extract, store: Store): ExtractReport {
  const src = extractSource(extract, store);
  const { directives } = src;
  const result = replay(src, { systemId: extract.systemId, from: extract.from, to: extract.to });

  const inScope = result.dispatches.map((r) => r.dispatch);
  const fields: FieldCoverage[] = directives
    .filter((r) => r.needs)
    .filter((r) => extract.systemId === 'all' || r.systemId === extract.systemId)
    .map((r) => {
      const read = inScope.filter((t) => t.systemId === r.systemId && deviceMatches(r.devices, t.device) && r.causes.includes(t.cause));
      return { directiveId: r.id, field: r.needs!.field, read: read.length, recorded: read.filter((t) => t.at >= r.needs!.since).length, since: r.needs!.since };
    });

  const span = extract.to - extract.from;
  const gaps = extract.gaps
    .filter((g) => g.to > extract.from && g.from < extract.to && (extract.systemId === 'all' || g.systemId === 'all' || g.systemId === extract.systemId))
    .map((g) => ({ ...g, from: Math.max(g.from, extract.from), to: Math.min(g.to, extract.to) }));
  // Only gaps that cover every system count against the whole calendar.
  const missing = gaps.filter((g) => g.systemId === 'all' || g.systemId === extract.systemId).reduce((n, g) => n + (g.to - g.from), 0);

  const changed = directives
    .filter((r) => extract.statusThen[r.id])
    .map((r) => ({ id: r.id, name: r.name, then: extract.statusThen[r.id]!, now: store.find((s) => s.id === r.id)?.status ?? r.status }))
    .filter((c) => c.then !== c.now);

  const newRefits = REFITS.filter((w) => !extract.refitIds.includes(w.id) && (extract.systemId === 'all' || w.systemId === extract.systemId)).map((w) => ({ id: w.id, name: w.name }));

  const kept = inScope.length;
  return {
    extract,
    replay: result,
    diagnostics: {
      rows: { read: kept + extract.dropped.duplicates + extract.dropped.noDevice, ...extract.dropped, kept },
      fields,
      gaps,
      calendarShare: span > 0 ? 1 - missing / span : 1,
      changed,
      newRefits,
    },
  };
}
