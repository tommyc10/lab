// Each service is plain data: parts on a grid, roads between them, and stories that walk the roads.
// Add another object to SERVICES and the map, captions, what-ifs and questions all work for it.

export type Kind = 'checkpoint' | 'mast' | 'gate' | 'belt' | 'engine' | 'archive' | 'dish' | 'squad' | 'ledger' | 'table' | 'pad' | 'walker'
  | 'academy' | 'command' | 'muster' | 'ship' | 'garrison' | 'report' | 'patrol' | 'medbay'

export type Part = {
  id: string
  kind: Kind
  /** what anyone would call it, and what an engineer would */
  name: string
  tech: string
  /** where it sits in the flow: columns run left to right, rows top to bottom */
  col: number
  row: number
  does: string
  why: string
  /** what people notice when it stops, and which parts stop with it */
  down: string
  stops: string[]
}

export type Step = {
  at: string
  title: string
  text: string
  /** what the request is carrying, shown above it */
  carry: string
  ms: number
  call: string
  body?: string
  tone?: 'alarm' | 'clear'
  fx?: 'cut' | 'crowd' | 'launch'
  /** for slow stories: when this happens, in words */
  when?: string
}

export type Scenario = { id: string; name: string; steps: Step[]; end: string }
export type Question = { q: string; words: string; text: string; parts: string[] }

export type Area = 'Garrison' | 'Field' | 'Logistics'
export type Stage = 'Live' | 'Rolling out' | 'Pilot'

export type Service = {
  id: string
  name: string
  pitch: string
  area: Area
  stage: Stage
  /** where it is in use, in one line */
  rollout: string
  owner: string
  start: string
  parts: Part[]
  /** which parts talk to each other, in the usual direction */
  roads: [string, string][]
  scenarios: Scenario[]
  questions: Question[]
}

// ---- Droid Check ----

const scanIn: Step[] = [
  { at: 'scanner', title: 'A trooper scans a droid', text: 'The scanner reads its markings and shape. The trooper does nothing else from here.', carry: 'Who is this droid?', ms: 40, call: 'capture()', body: '{ "unit": "R2", "marks": "blue, white", "post": 14 }' },
  { at: 'relay', title: 'The relay sends it on', text: 'A mast at the garrison carries the scan up to the service. It keeps a copy until it hears back.', carry: 'Who is this droid?', ms: 90, call: 'POST /scans', body: '{ "scan": "4471", "retry": true }' },
  { at: 'door', title: 'The front door checks the pass', text: 'Every scanner has its own pass. No valid pass, no entry, so nobody can send in fake scans.', carry: 'Scan and pass', ms: 25, call: 'verify(pass)', body: '{ "scanner": "SC-14", "valid": true }' },
  { at: 'line', title: 'It joins the waiting line', text: 'Scans wait their turn in order. If a thousand arrive at once, they queue here and none are lost.', carry: 'Scan 4471', ms: 30, call: 'scans.push()', body: '{ "position": 3 }' },
  { at: 'matcher', title: 'The matcher picks it up', text: 'This is the part that thinks. It turns the markings into a description it can search for.', carry: 'Scan 4471', ms: 160, call: 'describe(scan)', body: '{ "model": "astromech", "colour": "blue" }' },
]

const droid: Service = {
  id: 'droid', name: 'Droid Check', area: 'Garrison', stage: 'Rolling out', rollout: 'Rolling out to Outer Rim garrisons', owner: 'Garrison Systems',
  pitch: 'A trooper scans a droid. In under a second they know whether to stop it.',
  start: 'Follow one scan',
  parts: [
    { id: 'scanner', kind: 'checkpoint', name: 'Checkpoint', tech: 'Scanner client', col: 0, row: 1, does: 'Reads a droid and shows the trooper a red or green light.', why: 'It is the only part a trooper ever sees, so it has one button and one answer.', down: 'This checkpoint goes back to checking by eye. Every other checkpoint carries on.', stops: [] },
    { id: 'relay', kind: 'mast', name: 'Relay', tech: 'Edge relay', col: 1, row: 1, does: 'Carries scans from the garrison to the service.', why: 'Field links drop all the time. The relay keeps each scan and tries again.', down: 'Scans from this garrison stop. Other garrisons have their own relay and do not notice.', stops: ['scanner'] },
    { id: 'door', kind: 'gate', name: 'Front door', tech: 'API gateway', col: 2, row: 1, does: 'Checks that each scan comes from a real Imperial scanner.', why: 'Stolen scanners exist. Their passes can be cancelled here in one place.', down: 'Nothing new gets in. Relays hold their scans and send them when it opens again.', stops: ['line', 'matcher', 'dispatch', 'squad'] },
    { id: 'line', kind: 'belt', name: 'Waiting line', tech: 'Message queue', col: 3, row: 1, does: 'Holds scans in order until the matcher is free.', why: 'Shift change brings a rush. The line soaks it up so nothing is dropped.', down: 'New scans have nowhere to wait, so the door turns them back to the relays.', stops: ['matcher', 'dispatch', 'squad'] },
    { id: 'matcher', kind: 'engine', name: 'Matcher', tech: 'Match workers', col: 4, row: 1, does: 'Compares each droid with the wanted list and decides.', why: 'There are several of them. One can stop and the others take its work.', down: 'Scans pile up safely in the line. Answers start again as soon as one matcher is back.', stops: ['dispatch', 'squad', 'log'] },
    { id: 'list', kind: 'archive', name: 'Wanted list', tech: 'Records database', col: 4, row: 2, does: 'Holds every droid the Army is looking for.', why: 'One shared list means a droid added on one world is wanted on all of them.', down: 'The matcher uses its last copy, up to an hour old, and marks its answers as unconfirmed.', stops: [] },
    { id: 'log', kind: 'ledger', name: 'Logbook', tech: 'Audit log', col: 4, row: 0, does: 'Writes down every scan and every answer.', why: 'When someone asks why a droid was let through, there is a record.', down: 'Troopers see "checking". No answer goes back to a gate until it has been written down.', stops: ['scanner'] },
    { id: 'dispatch', kind: 'dish', name: 'Dispatcher', tech: 'Alert service', col: 5, row: 1, does: 'Finds the closest squad and calls them.', why: 'The trooper at the gate should not have to leave it.', down: 'The gate still shows red, and the trooper calls for help by comlink.', stops: ['squad'] },
    { id: 'squad', kind: 'squad', name: 'Nearest squad', tech: 'Squad comlinks', col: 6, row: 1, does: 'Gets the location, a picture and the order to hold the droid.', why: 'One squad is called, not the whole garrison.', down: 'If nobody answers in ten seconds, the dispatcher calls the next closest squad.', stops: [] },
  ],
  roads: [['scanner', 'relay'], ['relay', 'door'], ['door', 'line'], ['line', 'matcher'], ['matcher', 'list'], ['matcher', 'dispatch'], ['dispatch', 'squad'], ['matcher', 'log'], ['log', 'scanner']],
  scenarios: [
    { id: 'wanted', name: 'A wanted droid', end: 'The droid is held, a squad is on its way, and the trooper pressed one button.', steps: [
      ...scanIn,
      { at: 'list', title: 'The wanted list has a match', text: 'Same model, same colours, reported missing over Tatooine. The list says to hold it.', carry: 'Match found', ms: 45, call: 'SELECT * FROM wanted', body: '{ "match": 0.97, "order": "hold" }', tone: 'alarm' },
      { at: 'dispatch', title: 'The dispatcher finds help', text: 'It looks for the closest squad that is free. They are two streets away.', carry: 'Hold this droid', ms: 60, call: 'nearest(post: 14)', body: '{ "squad": "TK-7", "metres": 180 }', tone: 'alarm' },
      { at: 'squad', title: 'The squad gets the call', text: 'They see a picture, a place and one order. They are moving before the trooper looks up.', carry: 'Hold this droid', ms: 70, call: 'notify(squad)', body: '{ "received": true }', tone: 'alarm' },
      { at: 'log', title: 'It goes in the logbook', text: 'The scan, the match and the order are written down before the trooper is told the answer.', carry: 'Stop', ms: 20, call: 'audit.write()', body: '{ "entry": 88213 }', tone: 'alarm' },
      { at: 'scanner', title: 'The gate turns red', text: 'The trooper sees a red light and one word: stop.', carry: 'Stop', ms: 80, call: '200 OK', body: '{ "answer": "stop" }', tone: 'alarm' },
    ] },
    { id: 'ordinary', name: 'An ordinary droid', end: 'Most scans end like this. The droid barely slows down.', steps: [
      ...scanIn,
      { at: 'list', title: 'Nothing on the wanted list', text: 'The closest entry is a different model. This droid is not wanted by anyone.', carry: 'No match', ms: 45, call: 'SELECT * FROM wanted', body: '{ "match": 0.08 }', tone: 'clear' },
      { at: 'log', title: 'It goes in the logbook', text: 'Ordinary scans are written down too. That is how a pattern gets noticed later.', carry: 'Let it through', ms: 20, call: 'audit.write()', body: '{ "entry": 88214 }', tone: 'clear' },
      { at: 'scanner', title: 'The gate turns green', text: 'The trooper waves it through. No squad was called and nobody was interrupted.', carry: 'Let it through', ms: 80, call: '200 OK', body: '{ "answer": "pass" }', tone: 'clear' },
    ] },
    { id: 'link', name: 'The link drops', end: 'The answer came four seconds late, and no scan was lost.', steps: [
      scanIn[0],
      { at: 'relay', title: 'The link goes down', text: 'A sandstorm cuts the garrison off. The scan gets as far as the relay and stops.', carry: 'Cannot get through', ms: 90, call: 'POST /scans', body: '{ "error": "timeout" }', fx: 'cut', tone: 'alarm' },
      { at: 'relay', title: 'The relay holds on to it', text: 'It keeps the scan and tries again after one second, then two. The trooper sees "checking".', carry: 'Trying again', ms: 3600, call: 'retry(backoff)', body: '{ "attempt": 3, "kept": 12 }', fx: 'cut' },
      { ...scanIn[2], title: 'The link is back', text: 'The held scans go through in the order they were taken. The front door checks each pass as usual.' },
      ...scanIn.slice(3),
      { at: 'list', title: 'Nothing on the wanted list', text: 'From here it is an ordinary scan. The rest of the service never knew there was a problem.', carry: 'No match', ms: 45, call: 'SELECT * FROM wanted', body: '{ "match": 0.11 }', tone: 'clear' },
      { at: 'log', title: 'The delay is written down', text: 'The logbook records the scan and how late it was, so a bad link can be found and fixed.', carry: 'Let it through', ms: 20, call: 'audit.write()', body: '{ "late_ms": 3600 }', tone: 'clear' },
      { at: 'scanner', title: 'The gate turns green', text: 'The trooper gets the answer without scanning again.', carry: 'Let it through', ms: 80, call: '200 OK', body: '{ "answer": "pass" }', tone: 'clear' },
    ] },
    { id: 'rush', name: 'A sudden rush', end: 'A thousand scans at once, and each trooper waited two extra seconds.', steps: [
      ...scanIn.slice(0, 3),
      { at: 'line', title: 'A thousand scans arrive', text: 'A transport lands and every gate is busy. The line fills up, and everything stays in order.', carry: 'Number 1,004', ms: 1900, call: 'scans.push()', body: '{ "position": 1004 }', fx: 'crowd' },
      { at: 'matcher', title: 'More matchers switch on', text: 'The service sees the line growing and starts two more matchers. They share the work.', carry: 'Scan 4471', ms: 160, call: 'scale(matchers: 3)', body: '{ "running": 3, "waiting": 212 }', fx: 'crowd' },
      { at: 'list', title: 'Nothing on the wanted list', text: 'All three matchers read the same list, so they always agree.', carry: 'No match', ms: 45, call: 'SELECT * FROM wanted', body: '{ "match": 0.04 }', fx: 'crowd', tone: 'clear' },
      { at: 'log', title: 'It goes in the logbook', text: 'When the line is short again, the extra matchers switch themselves off.', carry: 'Let it through', ms: 20, call: 'audit.write()', body: '{ "entry": 89218 }', tone: 'clear' },
      { at: 'scanner', title: 'The gate turns green', text: 'The trooper noticed a short wait. Nobody had to do anything.', carry: 'Let it through', ms: 80, call: '200 OK', body: '{ "answer": "pass" }', tone: 'clear' },
    ] },
  ],
  questions: [
    { q: 'What happens if the link goes down?', words: 'link down network connection drop offline signal lost sandstorm retry relay', text: 'The relay keeps every scan and tries again until it gets through. Troopers see "checking" instead of an answer. Nothing is lost and nobody has to scan twice.', parts: ['scanner', 'relay'] },
    { q: 'Can a stolen scanner be used against us?', words: 'stolen fake security safe pass hack rebel spy secure identity', text: 'Not for long. Each scanner has its own pass, checked at the front door on every scan. Cancel the pass and that scanner is useless everywhere at once.', parts: ['scanner', 'door'] },
    { q: 'How does it cope with a busy day?', words: 'busy rush load scale many crowd slow capacity traffic queue wait', text: 'Scans wait in line, in order, and extra matchers switch on when the line grows. The wait gets a little longer, but no scan is dropped.', parts: ['line', 'matcher'] },
    { q: 'Who finds out when there is a match?', words: 'who told match alert notify squad call found wanted', text: 'The closest free squad, and the trooper at the gate. The squad gets a picture, a place and an order. The trooper just sees a red light.', parts: ['matcher', 'dispatch', 'squad', 'scanner'] },
    { q: 'Is there a record of every scan?', words: 'record log audit history logbook evidence proof written', text: 'Yes. The answer is written in the logbook before the trooper sees it. If the logbook is down, the service waits until it can write.', parts: ['log', 'matcher'] },
  ],
}

// ---- Backup Call ----

const callIn: Step[] = [
  { at: 'trooper', title: 'A trooper asks for backup', text: 'They hold one button on the comlink. There is no time to explain, so nothing is asked.', carry: 'Need backup', ms: 30, call: 'hold(button)', body: '{ "trooper": "TK-421" }', tone: 'alarm' },
  { at: 'relay', title: 'The relay puts it first', text: 'Calls for backup jump ahead of all other traffic on the mast.', carry: 'Need backup', ms: 60, call: 'POST /calls', body: '{ "priority": 1 }', tone: 'alarm' },
  { at: 'locate', title: 'The locator finds them', text: 'It works out where the call came from, using the three closest masts.', carry: 'Need backup here', ms: 140, call: 'triangulate()', body: '{ "grid": "J-19", "metres": 4 }', tone: 'alarm' },
  { at: 'planner', title: 'The planner takes over', text: 'It knows where help is needed. Now it has to choose who goes.', carry: 'Who is closest?', ms: 80, call: 'plan(call)', body: '{ "need": "squad, transport" }' },
]

const backup: Service = {
  id: 'backup', name: 'Backup Call', area: 'Field', stage: 'Live', rollout: 'Live in every garrison', owner: 'Field Comms',
  pitch: 'A patrol in trouble holds one button. Help is on its way before they let go.',
  start: 'Follow one call',
  parts: [
    { id: 'trooper', kind: 'squad', name: 'Patrol', tech: 'Comlink client', col: 0, row: 1, does: 'Sends the call and hears how long help will take.', why: 'It has to work with one hand, in the dark, under fire.', down: 'If a comlink breaks, any other comlink in the patrol can make the call.', stops: [] },
    { id: 'relay', kind: 'mast', name: 'Relay', tech: 'Priority relay', col: 1, row: 1, does: 'Carries the call to base ahead of everything else.', why: 'A call for help should never wait behind a supply report.', down: 'Comlinks switch to the next mast on their own.', stops: [] },
    { id: 'locate', kind: 'table', name: 'Locator', tech: 'Positioning service', col: 2, row: 1, does: 'Works out where the call came from.', why: 'People under fire give bad directions.', down: 'The planner uses the last place the patrol checked in.', stops: [] },
    { id: 'planner', kind: 'engine', name: 'Planner', tech: 'Dispatch planner', col: 3, row: 1, does: 'Chooses which squad goes and how they get there.', why: 'Choosing by hand took four minutes. This takes less than a second.', down: 'Calls ring at the duty desk, and an officer chooses by hand.', stops: ['hangar'] },
    { id: 'roster', kind: 'archive', name: 'Duty roster', tech: 'Roster database', col: 3, row: 2, does: 'Knows who is on shift, where they are and whether they are free.', why: 'It stops the same squad being sent to two places.', down: 'The planner calls all squads and takes the first to answer.', stops: [] },
    { id: 'hangar', kind: 'pad', name: 'Hangar', tech: 'Launch control', col: 4, row: 1, does: 'Gets a transport ready and opens the doors.', why: 'The crew hears the order and the route at the same moment.', down: 'Squads go by ground. It takes longer, and the patrol is told so.', stops: [] },
  ],
  roads: [['trooper', 'relay'], ['relay', 'locate'], ['locate', 'planner'], ['planner', 'roster'], ['planner', 'hangar'], ['planner', 'trooper']],
  scenarios: [
    { id: 'near', name: 'A squad is close by', end: 'From button to orders in under a second. The patrol knows exactly how long to hold.', steps: [
      ...callIn,
      { at: 'roster', title: 'The roster shows who is free', text: 'Two squads are close. One is already on a job, so the other is picked.', carry: 'Squad 9 is free', ms: 50, call: 'SELECT * FROM squads', body: '{ "free": ["9"], "busy": ["4"] }', tone: 'clear' },
      { at: 'hangar', title: 'The transport takes off', text: 'The crew gets the route and the squad gets the order at the same moment.', carry: 'Go', ms: 120, call: 'launch(squad: 9)', body: '{ "minutes": 6 }', tone: 'clear', fx: 'launch' },
      { at: 'trooper', title: 'The patrol hears a time', text: 'One short message: six minutes. Now they know how long they have to hold.', carry: 'Six minutes', ms: 90, call: 'reply(eta)', body: '{ "eta": "6 min" }', tone: 'clear' },
    ] },
    { id: 'none', name: 'Nobody is free', end: 'Help came from further away, and nobody had to ask twice.', steps: [
      ...callIn,
      { at: 'roster', title: 'Every squad is busy', text: 'The roster has nobody to offer at this garrison.', carry: 'Nobody free', ms: 50, call: 'SELECT * FROM squads', body: '{ "free": [] }', tone: 'alarm' },
      { at: 'planner', title: 'The planner looks further out', text: 'It does not give up or ask the patrol to call back. It asks the next garrison along.', carry: 'Try the next garrison', ms: 210, call: 'widen(radius: 40)', body: '{ "garrison": "Mos Eisley" }' },
      { at: 'hangar', title: 'A transport is borrowed', text: 'The next garrison lends a squad, and the transport collects them on the way.', carry: 'Go', ms: 120, call: 'launch(squad: 22)', body: '{ "minutes": 14 }', tone: 'clear', fx: 'launch' },
      { at: 'trooper', title: 'The patrol hears the truth', text: 'Fourteen minutes. It is not what they wanted, but they can plan around it.', carry: 'Fourteen minutes', ms: 90, call: 'reply(eta)', body: '{ "eta": "14 min" }', tone: 'clear' },
    ] },
  ],
  questions: [
    { q: 'How does it know where they are?', words: 'where location find position know place locate map', text: 'The locator compares how strong the call is at the three closest masts. That puts the patrol within about four metres.', parts: ['trooper', 'relay', 'locate'] },
    { q: 'What if every squad is busy?', words: 'busy nobody free squad none available full', text: 'The planner asks the next garrison along, and keeps going outwards until somebody can go. The patrol never has to call twice.', parts: ['planner', 'roster', 'hangar'] },
    { q: 'What does the patrol see?', words: 'patrol see trooper hear answer message reply time', text: 'One message with a time in minutes. They are told the real figure even when it is bad news.', parts: ['planner', 'trooper'] },
  ],
}

// ---- Walker Care ----

const readingIn: Step[] = [
  { at: 'walker', title: 'A walker takes a step', text: 'Sensors in each leg feel every step. The crew does not have to do anything.', carry: 'How the knee feels', ms: 20, call: 'sample(leg: 3)', body: '{ "heat": 94, "shake": 0.7 }' },
  { at: 'relay', title: 'The relay sends a summary', text: 'Thousands of readings are boiled down to one short note each minute.', carry: 'One minute of readings', ms: 110, call: 'POST /readings', body: '{ "walker": "AT-31", "samples": 6000 }' },
  { at: 'watcher', title: 'The watcher compares it', text: 'It knows how a healthy leg feels. This one is running hot.', carry: 'Is this normal?', ms: 180, call: 'compare(normal)', body: '{ "odd": true }' },
]

const walker: Service = {
  id: 'walker', name: 'Walker Care', area: 'Logistics', stage: 'Pilot', rollout: 'In pilot on Hoth and Lothal', owner: 'Armour Engineering',
  pitch: 'Walkers report a worn part before it breaks, so they get fixed at base and not in a snowfield.',
  start: 'Follow one reading',
  parts: [
    { id: 'walker', kind: 'walker', name: 'Walker', tech: 'Leg sensors', col: 0, row: 1, does: 'Measures heat and shake in every leg as it walks.', why: 'A leg gets hot days before it fails.', down: 'A walker with a dead sensor is checked by hand at the end of each day.', stops: [] },
    { id: 'relay', kind: 'mast', name: 'Relay', tech: 'Field relay', col: 1, row: 1, does: 'Sends a short summary home once a minute.', why: 'The full readings would fill the link on their own.', down: 'The walker stores its readings and sends them when it is back in range.', stops: [] },
    { id: 'watcher', kind: 'engine', name: 'Watcher', tech: 'Anomaly model', col: 2, row: 1, does: 'Spots a leg that does not feel right.', why: 'It watches every walker at once, all day. No engineer could.', down: 'Readings are kept and checked later. Walkers keep walking.', stops: ['parts', 'bay'] },
    { id: 'history', kind: 'archive', name: 'Repair history', tech: 'Maintenance records', col: 2, row: 2, does: 'Remembers every fault and what fixed it.', why: 'The same knee has failed before, and someone wrote down why.', down: 'The watcher still raises the alarm, but cannot suggest a fix.', stops: [] },
    { id: 'parts', kind: 'belt', name: 'Parts store', tech: 'Inventory service', col: 3, row: 1, does: 'Sets the right part aside before the walker arrives.', why: 'Waiting for a part used to take longer than fitting it.', down: 'The workshop orders the part by hand.', stops: [] },
    { id: 'bay', kind: 'pad', name: 'Workshop', tech: 'Bay scheduler', col: 4, row: 1, does: 'Books a bay and a crew for the repair.', why: 'A walker that arrives without a booking blocks the door.', down: 'The duty engineer books the bay on paper.', stops: [] },
  ],
  roads: [['walker', 'relay'], ['relay', 'watcher'], ['watcher', 'history'], ['watcher', 'parts'], ['parts', 'bay'], ['bay', 'walker'], ['watcher', 'walker']],
  scenarios: [
    { id: 'worn', name: 'A worn knee', end: 'Fixed in one evening, three days before it would have failed.', steps: [
      ...readingIn,
      { at: 'history', title: 'It has happened before', text: 'Eleven other walkers ran hot like this. A worn knee bearing was the cause every time.', carry: 'Worn knee bearing', ms: 60, call: 'SELECT * FROM repairs', body: '{ "cause": "bearing", "seen": 11 }', tone: 'alarm' },
      { at: 'parts', title: 'The part is set aside', text: 'There is one bearing left on the shelf. It now has this walker\'s name on it.', carry: 'Bearing reserved', ms: 70, call: 'reserve(part)', body: '{ "left": 0 }' },
      { at: 'bay', title: 'The workshop is booked', text: 'Bay four is free tonight. A crew and the part will both be there.', carry: 'Bay 4, tonight', ms: 80, call: 'book(bay: 4)', body: '{ "at": "19:00" }', tone: 'clear' },
      { at: 'walker', title: 'The crew is told', text: 'One message: finish the patrol, then come to bay four. There is no alarm and no breakdown.', carry: 'Bay 4, tonight', ms: 90, call: 'notify(crew)', body: '{ "read": true }', tone: 'clear' },
    ] },
    { id: 'false', name: 'A false alarm', end: 'Nobody was pulled off patrol for a warm day.', steps: [
      ...readingIn,
      { at: 'history', title: 'The history explains it', text: 'Every walker on this world runs hot at midday. It is the weather.', carry: 'Only the weather', ms: 60, call: 'SELECT * FROM repairs', body: '{ "cause": "climate" }', tone: 'clear' },
      { at: 'walker', title: 'The crew is left alone', text: 'The watcher learns from it, and will not ask about midday heat here again.', carry: 'All fine', ms: 40, call: 'learn(ignore)', body: '{ "alert": false }', tone: 'clear' },
    ] },
  ],
  questions: [
    { q: 'How early does it spot a fault?', words: 'early when soon before predict spot days time', text: 'Usually three days. A failing leg gets hotter long before the crew can feel anything wrong.', parts: ['walker', 'watcher'] },
    { q: 'Does it raise false alarms?', words: 'false alarm wrong mistake error trust', text: 'It checks the repair history before telling anyone. If the weather explains the reading, the crew never hears about it.', parts: ['watcher', 'history'] },
    { q: 'What if the part is not in stock?', words: 'part stock store missing order supply spare', text: 'The parts store orders it, and the workshop is booked for the day it arrives. Three days of warning is normally enough.', parts: ['parts', 'bay'] },
  ],
}

export const SERVICES = [droid, backup, walker]

const words = (s: string) => (s.toLowerCase().match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/(ies|es|s)$/, ''))
const COMMON = new Set(['the', 'what', 'how', 'why', 'who', 'doe', 'and', 'for', 'are', 'can', 'happen', 'this', 'that', 'when', 'with', 'there', 'get', 'about', 'tell'].map((w) => words(w)[0] ?? w))

/** Finds the written answer that shares the most words, then the part that does, then admits there is none. */
export function answer(s: Service, q: string): Question {
  const exact = s.questions.find((x) => x.q === q)
  if (exact) return exact
  const asked = words(q).filter((w) => !COMMON.has(w))
  const score = (t: string) => { const has = new Set(words(t)); return asked.filter((w) => has.has(w)).length }
  const best = s.questions.map((x) => ({ x, n: score(x.words) })).sort((a, b) => b.n - a.n)[0]
  const part = s.parts.map((p) => ({ p, n: score(`${p.name} ${p.name} ${p.tech} ${p.does}`) })).sort((a, b) => b.n - a.n)[0]
  if (best.n > 0 && best.n >= part.n) return { ...best.x, q }
  if (part.n > 0) return { q, words: '', text: `${part.p.name}: ${part.p.does} ${part.p.why}`, parts: [part.p.id] }
  return { q, words: '', text: `The briefing for ${s.name} does not cover that. Try asking about one of the parts on the map.`, parts: [] }
}

/** Services on the way: shown on the home page, not open yet. */
export const PLANNED: { name: string; pitch: string; area: Area; when: string }[] = [
  { name: 'Ration Run', pitch: 'Supply drops to outposts, tracked from depot to door.', area: 'Logistics', when: 'Early next year' },
  { name: 'Medbay Queue', pitch: 'Wounded troopers seen in order of need, in every garrison.', area: 'Field', when: 'Spring' },
  { name: 'Pass Office', pitch: 'Travel passes for civilians, checked at any gate.', area: 'Garrison', when: 'Summer' },
]
