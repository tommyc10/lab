/* The shape of the data. A person is let in by their comm address and sees only the parts of
 * the operation a commander has ticked for them.
 *
 * The parts form one tree: a stream holds sub-streams, a sub-stream holds crews.
 * Clearance is given at any level. Ticking a stream or a sub-stream gives the whole of it, so
 * whatever is added to it later is included too; ticking crews one by one gives
 * just those. */

export type ScopeKind = 'stream' | 'substream' | 'crew';

export interface Scope {
  id: string;
  name: string;
  kind: ScopeKind;
  /** Empty for a crew. */
  children: Scope[];
}

export type Role = 'officer' | 'commander';

/** Summoned: the email has gone, and they haven't signed in yet. */
export type PersonStatus = 'active' | 'summoned';

/** One change to a person's clearance, for their history. */
export interface Change {
  at: string;
  by: string;
  text: string;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: PersonStatus;
  /** What they've been given: the ids of streams, sub-streams and crews.
   *  Never an id whose stream or sub-stream is also here (see model/scopes.ts). */
  grants: string[];
  /** When they were summoned. */
  summonedAt: string;
  /** When they last signed in. Summoned people haven't yet. */
  lastSeen?: string;
  /** Newest first. */
  history: Change[];
}

/** A change to someone's clearance that hasn't been saved yet. */
export interface Draft {
  role: Role;
  grants: string[];
}
