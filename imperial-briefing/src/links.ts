// How the services talk to each other. Each link is one thing one service hands another,
// from one of its parts to one of the other's, with what happens when that hand-off fails.

export type Link = {
  id: string
  from: string
  to: string
  /** the part on each side that does the talking */
  fromPart: string
  toPart: string
  /** what travels along it, short enough to sit on the line */
  sends: string
  why: string
  often: string
  /** what happens while the link itself is broken */
  broken: string
  /** the receiver, while the sender is down */
  quiet: string
  /** the sender, while the receiver is down */
  stuck: string
}

export const LINKS: Link[] = [
  {
    id: 'hold', from: 'droid', to: 'backup', fromPart: 'dispatch', toPart: 'planner', sends: 'Hold this droid',
    why: 'Droid Check does not keep its own list of squads. When it finds a wanted droid, its dispatcher asks Backup Call to pick the closest free squad and send them.',
    often: 'About 30 times a day', broken: 'The gate still shows red, and the trooper calls the duty desk by comlink.',
    quiet: 'No droid alerts come in. Backup Call carries on with calls from patrols.', stuck: 'The gate still shows red, and the trooper calls the duty desk by comlink.',
  },
  {
    id: 'sightings', from: 'droid', to: 'troops', fromPart: 'log', toPart: 'command', sends: 'Sightings',
    why: 'Every wanted droid is pinned to the region it turned up in, so Sector Command can see where Rebel activity is rising before it becomes unrest.',
    often: 'Every night', broken: 'Sector Command plans the week without the sightings, and leans on the garrison reports.',
    quiet: 'Sector Command plans the week without the sightings.', stuck: 'The logbook keeps the sightings and sends them all once Sector Command is back.',
  },
  {
    id: 'roster', from: 'troops', to: 'backup', fromPart: 'report', toPart: 'roster', sends: 'Who is posted where',
    why: 'The morning strength report fills Backup Call\'s duty roster, so the planner knows which squads are in which region today.',
    often: 'Every morning at 0600', broken: 'The roster keeps yesterday\'s list. A squad that moved overnight may be called to the wrong place.',
    quiet: "The duty roster keeps yesterday's list. A squad that moved overnight may be called to the wrong place.", stuck: 'The strength report is still filed. Backup Call reads it when it is back.',
  },
  {
    id: 'unmet', from: 'backup', to: 'troops', fromPart: 'planner', toPart: 'command', sends: 'Nobody was free',
    why: 'When a call finds every squad busy, Sector Command is told at once, and that region moves up the list for the next lift.',
    often: 'A few times a week', broken: 'Sector Command only finds out from the next morning\'s report.',
    quiet: 'Sector Command only hears about unanswered calls from the morning report.', stuck: 'The planner keeps a list of calls nobody could answer and sends it when Sector Command is back.',
  },
  {
    id: 'blocks', from: 'walker', to: 'backup', fromPart: 'bay', toPart: 'hangar', sends: 'Walkers in the workshop',
    why: 'The workshop tells Backup Call which walkers are up on blocks, so a squad is never sent to a walker that cannot walk.',
    often: 'Whenever a bay is booked', broken: 'The planner may pick a walker that is being repaired. The crew finds out at the hangar and takes the next one.',
    quiet: 'Backup Call cannot see which walkers are in the workshop, so crews check at the hangar.', stuck: 'Bookings carry on. Backup Call catches up when it is back.',
  },
  {
    id: 'cargo', from: 'walker', to: 'troops', fromPart: 'parts', toPart: 'lift', sends: 'Parts for the next lift',
    why: 'Spare parts ride on the troop lifts instead of waiting for a supply ship, so a part reaches the outer garrisons in days, not weeks.',
    often: 'Most lifts carry some', broken: 'Parts go on the weekly supply ship instead, about five days slower.',
    quiet: 'Lifts leave without spare parts. Nothing else changes for the troops.', stuck: 'Parts go on the weekly supply ship instead, about five days slower.',
  },
]

/** Things every service leans on but none of them owns. */
export const SHARED = [
  { id: 'mesh', name: 'Relay network', tech: 'Field relay mesh', owner: 'Signals Corps', users: ['droid', 'backup', 'walker', 'troops'], does: 'Carries every message between the field and the services. Each service has its own relays on the same network.' },
  { id: 'passes', name: 'Pass registry', tech: 'Identity service', owner: 'Imperial Security Bureau', users: ['droid', 'backup'], does: 'Knows every real scanner and comlink, so a stolen one can be shut out in one place.' },
]

export const linksOf = (id: string) => LINKS.filter((l) => l.from === id || l.to === id)
export const between = (a: string, b: string) => LINKS.filter((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a))

/** What each other service does while this one is down: it loses what this one sends, or cannot hand over what it sends this one. */
export const fallout = (id: string) => linksOf(id).map((l) =>
  l.from === id ? { link: l, other: l.to, verb: 'loses', text: l.quiet } : { link: l, other: l.from, verb: 'cannot send', text: l.stuck })

/** Services not built yet, and what they will hand over once they are. */
export const SOON = [
  { id: 'ration', name: 'Ration Run', when: 'Early next year', pitch: 'Supply drops to outposts, tracked from depot to door.' },
  { id: 'medbay', name: 'Medbay Queue', when: 'Spring', pitch: 'Wounded troopers seen in order of need, in every garrison.' },
  { id: 'passoffice', name: 'Pass Office', when: 'Summer', pitch: 'Travel passes for civilians, checked at any gate.' },
]
export const SOON_LINKS = [
  { id: 'p-drops', from: 'troops', to: 'ration', sends: 'Where to drop supplies' },
  { id: 'p-wounded', from: 'backup', to: 'medbay', sends: 'Wounded on the way' },
  { id: 'p-passes', from: 'passoffice', to: 'droid', sends: 'Civilian passes' },
]
