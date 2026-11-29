/* What the aide knows. Three bodies of knowledge, each keyed so the panel never branches on a
 * page or a topic:
 *
 *   MISSIONS   the first watch: seven things a new officer does once, in order. Each one is
 *              ticked off by watching what the person actually does (see `meets`), never by
 *              the person ticking a box.
 *   BRIEFS     one per page: what it's for, and the parts of it worth pointing at.
 *   HANDBOOK   answers for the Ask tab, found by the words in a question (see `answer`).
 *
 * It answers from this handbook, not from live data, and says so in its greeting. */

import type { ReactNode } from 'react';
import { goKey, type PageId } from '../../lib/route';

// ---------- what the aide hears ----------

/** Something the person did that a mission might be waiting for. */
export type Signal =
  | { kind: 'route'; page: PageId; parts: string[] }
  | { kind: 'palette'; page?: undefined }
  /** G, then a letter, took them to a page. */
  | { kind: 'chord'; page: PageId }
  /** Something was picked in a page's list, by click or J and K. Not every page puts it in the address. */
  | { kind: 'pick'; page: PageId };

// ---------- the first watch ----------

export type MissionId = 'bridge' | 'palette' | 'breach' | 'signals' | 'directive' | 'chord' | 'projection';

export interface Mission {
  id: MissionId;
  title: string;
  /** Why it matters, in one sentence. */
  why: string;
  /** Where it's done. Pressing the mission row goes there. */
  page: PageId;
  href: string;
  meets: (s: Signal) => boolean;
}

export const MISSIONS: Mission[] = [
  {
    id: 'bridge',
    title: 'Read the hour',
    why: 'The bridge leads with how many signals reached an officer this hour. It is the one figure a watch is judged by.',
    page: 'bridge',
    href: '#/',
    meets: (s) => s.kind === 'route' && s.page === 'bridge',
  },
  {
    id: 'palette',
    title: 'Jump with ⌘K',
    why: 'Every page, directive, breach and system is a few letters away. Most officers never touch the sidebar again.',
    page: 'bridge',
    href: '#/',
    meets: (s) => s.kind === 'palette',
  },
  {
    id: 'breach',
    title: 'Follow one breach',
    why: 'Each breach shows how far it got and why, checkpoint by checkpoint. Red means a directive hid something real.',
    page: 'breaches',
    href: '#/breaches',
    meets: (s) => s.page === 'breaches' && ((s.kind === 'route' && s.parts.length > 0) || s.kind === 'pick'),
  },
  {
    id: 'signals',
    title: 'Watch the stream',
    why: 'Every signal of the last hour, and what became of it. This is where chatter turns into directives.',
    page: 'signals',
    href: '#/signals',
    meets: (s) => s.kind === 'route' && s.page === 'signals',
  },
  {
    id: 'directive',
    title: "Read a directive's evidence",
    why: 'A directive hides signals from people. Before you sanction one, read what it would have hidden.',
    page: 'directives',
    href: '#/directives',
    meets: (s) => s.page === 'directives' && ((s.kind === 'route' && s.parts.length > 0) || s.kind === 'pick'),
  },
  {
    id: 'chord',
    title: 'Move without the mouse',
    why: 'Press G, then a page’s letter. G B is Breaches, G D is Directives. The sidebar shows each one when you point at it.',
    page: 'bridge',
    href: '#/',
    meets: (s) => s.kind === 'chord',
  },
  {
    id: 'projection',
    title: 'Look ahead',
    why: 'The projection says what the next weeks should hold, from the patterns the debrief found.',
    page: 'projection',
    href: '#/projection',
    meets: (s) => s.kind === 'route' && s.page === 'projection',
  },
];

/** The first mission not done yet, in order. */
export const nextMission = (done: readonly MissionId[]) => MISSIONS.find((m) => !done.includes(m.id));

// ---------- the pages ----------

export interface Point {
  text: ReactNode;
  /** A selector for the real element. The panel offers "Show me" only when it's on screen. */
  target: string;
}

export interface Brief {
  name: string;
  summary: ReactNode;
  points: Point[];
  /** Pages with a guided tour (? starts it). */
  tour?: boolean;
  /** Questions to offer on the Ask tab while this page is showing. */
  asks: string[];
}

const tour = (name: string) => `[data-tour="${name}"]`;

export const BRIEFS: Record<Exclude<PageId, 'login'>, Brief> = {
  bridge: {
    name: 'Bridge',
    summary: <>How the station is this hour, and the one thing to look at first.</>,
    points: [
      { text: <>The big number is how many signals <b>reached an officer</b> in the last hour.</>, target: '.hm-figure' },
      { text: <>Under it, the most pressing thing <b>waiting on you</b>. <kbd>J</kbd> <kbd>K</kbd> step through, <kbd>↵</kbd> opens it.</>, target: '.hm-need' },
      { text: <>Every crew is a point on the station. <b>Drag to turn it</b>, pick one to see its work.</>, target: '.hm-station' },
    ],
    asks: ['Where should I start?', 'What is a signal reaching an officer?', 'What do the colours mean?'],
  },
  breaches: {
    name: 'Breaches',
    summary: <>Every breach's journey: how far it got, and why, at each checkpoint.</>,
    points: [
      { text: <>Find a breach by its ID, system or words. <kbd>/</kbd> jumps here.</>, target: tour('ic-search') },
      { text: <>The verdict first, in one sentence. <b>Red</b> means a real breach was hidden.</>, target: tour('ic-head') },
      { text: <>The journey shows each checkpoint it passed, and where it stopped.</>, target: tour('ic-journey') },
    ],
    tour: true,
    asks: ['What is the difference between a signal and a breach?', 'What does red mean?', 'What is a journey?'],
  },
  signals: {
    name: 'Signals',
    summary: <>The stream: every signal of the last hour, and what became of it.</>,
    points: [
      { text: <>One dot is one signal. Height says where it ended up.</>, target: tour('al-water') },
      { text: <>Try the petitioned directives on the stream before anyone sanctions them.</>, target: tour('al-preview') },
      { text: <>The directives doing the work. Point at one to light up its signals.</>, target: tour('al-directives') },
    ],
    tour: true,
    asks: ['What does a directive do?', 'What happens to a hidden signal?', 'What do the colours mean?'],
  },
  refits: {
    name: 'Refits',
    summary: <>Planned work that is allowed to be chatty. Signals inside a refit are held back, not lost.</>,
    points: [
      { text: <>Refits sorted into crews. Late ones are <b>orange</b>.</>, target: tour('cw-list') },
      { text: <>One crew on a timeline, beside its neighbours.</>, target: tour('cw-timeline') },
      { text: <><kbd>M</kbd> plans the work for the picked refit.</>, target: tour('cw-detail') },
    ],
    tour: true,
    asks: ['What is a refit?', 'What do the colours mean?', 'What are the keyboard shortcuts?'],
  },
  directives: {
    name: 'Directives',
    summary: <>The directives that hide chatter, and the petitioned ones waiting for a decision.</>,
    points: [
      { text: <>Your crews first. A pinned crew shows on every page.</>, target: tour('crews') },
      { text: <>The queue. <b>Amber</b> dots are petitioned directives waiting on someone.</>, target: tour('rows') },
      { text: <>What the directive would have hidden, replayed over real signals.</>, target: tour('evidence') },
      { text: <>The decision. <kbd>S</kbd> sanctions, <kbd>X</kbd> denies, and every change needs a reason.</>, target: tour('decision') },
    ],
    tour: true,
    asks: ['How do I sanction a directive?', 'What are overnight suggestions?', 'What is a hold to confirm?'],
  },
  debrief: {
    name: 'Debrief',
    summary: <>Today's directives and refits replayed over past dispatches: what they would have explained, and the gaps worth tuning.</>,
    points: [
      { text: <>The replay: which past dispatches today's logic explains.</>, target: '.ol-rgrid' },
      { text: <>The page's keys. They're the same on every page with a list.</>, target: '.ol-keys' },
    ],
    asks: ['What is the debrief?', 'How is the debrief different from the projection?', 'What is a pattern?'],
  },
  projection: {
    name: 'Projections',
    summary: <>What the next weeks should hold, built from the patterns the debrief found.</>,
    points: [
      { text: <>The lead says what to expect, in a sentence.</>, target: '.ol-lead' },
      { text: <>Each panel morphs when you change the system, lookback or horizon.</>, target: '.ol-grid' },
      { text: <>The page's keys.</>, target: '.ol-keys' },
    ],
    asks: ['What is the projection built from?', 'What is a pattern?', 'What is the debrief?'],
  },
  clearance: {
    name: 'Clearance',
    summary: <>Who has been let in, and what each of them can see.</>,
    points: [
      { text: <>Everyone with clearance. Summonses not accepted yet say so.</>, target: '.mn-list' },
      { text: <>One person's scopes. <kbd>⌘</kbd><kbd>↵</kbd> saves, and every save can be undone.</>, target: '.ac-pane' },
    ],
    asks: ['How do I summon someone?', 'Can I undo a change to clearance?', 'Where should I start?'],
  },
};

export const briefFor = (page: PageId): Brief | null => (page === 'login' ? null : BRIEFS[page]);

// ---------- the handbook ----------

export type Action =
  /** `target`: point at it once the page has opened. */
  | { kind: 'go'; page: PageId; href: string; target?: string }
  | { kind: 'show'; target: string; label: string }
  | { kind: 'tour' };

export interface Entry {
  id: string;
  /** How it's offered as a suggestion. */
  question: string;
  /** Words and phrases that point to it. Phrases score higher than single words. */
  words: string[];
  body: ReactNode | ((page: PageId) => ReactNode);
  actions?: Action[] | ((page: PageId) => Action[]);
}

const go = (page: PageId, href: string, target?: string): Action => ({ kind: 'go', page, href, target });

export const HANDBOOK: Entry[] = [
  {
    id: 'start',
    question: 'Where should I start?',
    words: ['start', 'begin', 'first', 'new', 'onboard', 'learn', 'help', 'lost', 'overview', 'where to start'],
    body: (
      <>
        <p>Start on the <b>Bridge</b>. It says how many signals reached an officer this hour and the one thing waiting on you.</p>
        <p>Then follow the first watch in the Guide tab. Seven steps, about ten minutes, and each one ticks itself off when you do it.</p>
      </>
    ),
    actions: [go('bridge', '#/')],
  },
  {
    id: 'product',
    question: 'What is Imperial Ops?',
    words: ['imperial ops', 'what is this', 'system', 'product', 'purpose', 'for', 'about'],
    body: (
      <>
        <p>Imperial Ops decides which signals <b>reach an officer</b>. Directives hide the chatter, refits hold back planned work, and breaches gather what is real.</p>
        <p>Your duty on watch is to keep that line honest: hide nothing real, and wake nobody for chatter.</p>
      </>
    ),
  },
  {
    id: 'hailed',
    question: 'What is a signal reaching an officer?',
    words: ['reach', 'reached', 'person', 'hailed', 'page', 'woke', 'figure', 'number', 'big number', 'hour'],
    body: (
      <>
        <p>A signal <b>reaches an officer</b> when no directive hides it, no refit holds it, and it doesn't join a breach already open.</p>
        <p>Fewer is better, as long as nothing real was hidden on the way.</p>
      </>
    ),
    actions: (page) => (page === 'bridge' ? [{ kind: 'show', target: '.hm-figure', label: 'Show me' }] : [go('bridge', '#/', '.hm-figure')]),
  },
  {
    id: 'signal-breach',
    question: 'What is the difference between a signal and a breach?',
    words: ['difference', 'signal', 'breach', 'vs', 'versus'],
    body: (
      <>
        <p>A <b>signal</b> is one reading from one system. Hundreds arrive an hour.</p>
        <p>A <b>breach</b> is something real that a crew works on. Many signals can fold into one breach.</p>
      </>
    ),
    actions: [go('signals', '#/signals'), go('breaches', '#/breaches')],
  },
  {
    id: 'directive',
    question: 'What does a directive do?',
    words: ['directive', 'directives', 'hide', 'hidden', 'silence', 'chatter', 'filter'],
    body: (
      <>
        <p>A <b>directive</b> hides signals that match its conditions, so nobody is woken by them. Hidden signals are kept, never deleted.</p>
        <p>The one thing a directive must never do is hide a <b>real breach</b>. Every directive shows a replay of what it would have hidden.</p>
      </>
    ),
    actions: [go('directives', '#/directives')],
  },
  {
    id: 'sanction',
    question: 'How do I sanction a directive?',
    words: ['sanction', 'deny', 'decision', 'decide', 'enforce', 'rescind', 'reason'],
    body: (
      <>
        <p>Open the directive and read its evidence first. Then press <kbd>S</kbd> to sanction or <kbd>X</kbd> to deny.</p>
        <p>Every change needs a written reason of at least <b>12 characters</b>. <kbd>⌘</kbd><kbd>↵</kbd> submits it, and the result arrives as a toast.</p>
      </>
    ),
    actions: (page) => (page === 'directives' ? [{ kind: 'show', target: tour('decision'), label: 'Show me' }] : [go('directives', '#/directives', tour('rows'))]),
  },
  {
    id: 'hold',
    question: 'What is a hold to confirm?',
    words: ['hold', 'override', 'safety', 'two seconds', 'confirm'],
    body: (
      <>
        <p>If a directive fails a safety check, sanctioning it is an <b>override</b>. An orange row appears, and you hold the button for two seconds.</p>
        <p>Let go early and nothing happens. It is there so nobody overrides a check by accident.</p>
      </>
    ),
  },
  {
    id: 'overnight',
    question: 'What are overnight suggestions?',
    words: ['overnight', 'suggestion', 'suggestions', 'nightly', 'refresh', 'found overnight'],
    body: (
      <>
        <p>Each night a refresh reads the day's breaches and suggests directives for patterns it found. They wait at the top of Directives.</p>
        <p><kbd>O</kbd> jumps to them. <kbd>P</kbd> petitions one, <kbd>X</kbd> dismisses it, <kbd>T</kbd> tightens it. Undecided for three refreshes, it moves to the Unseen tab and waits there.</p>
      </>
    ),
    actions: (page) => (page === 'directives' ? [{ kind: 'show', target: tour('overnight'), label: 'Show me' }] : [go('directives', '#/directives', tour('overnight'))]),
  },
  {
    id: 'colours',
    question: 'What do the colours mean?',
    words: ['colour', 'colours', 'color', 'colors', 'red', 'green', 'amber', 'orange', 'grey', 'dot', 'status'],
    body: (
      <>
        <p>Everything is grey until something needs an officer. Then:</p>
        <ul>
          <li><b>Green</b> is in force, validated, or caught by a directive.</li>
          <li><b>Amber</b> is petitioned, waiting for a decision.</li>
          <li><b>Orange</b> is a warning: low confidence, late, or an override.</li>
          <li><b>Red</b> is danger: a real breach, or a hail that would be hidden.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'red',
    question: 'What does red mean?',
    words: ['red', 'danger', 'silenced', 'bad', 'wrong'],
    body: (
      <>
        <p><b>Red</b> means danger, and only danger: a real breach, or a hail a directive would hide.</p>
        <p>On a breach, a red verdict means a directive hid it. That's the first thing to fix.</p>
      </>
    ),
    actions: [go('breaches', '#/breaches')],
  },
  {
    id: 'keys',
    question: 'What are the keyboard shortcuts?',
    words: ['key', 'keys', 'keyboard', 'shortcut', 'shortcuts', 'hotkey', 'chord', 'without the mouse', 'mouse', 'navigate'],
    body: (
      <>
        <p>Every primary action has one key, shown on its button. Lists move with <kbd>J</kbd> <kbd>K</kbd>, and <kbd>/</kbd> searches.</p>
        <p><kbd>G</kbd> then a letter goes to a page: <kbd>G</kbd> <kbd>{goKey('breaches')}</kbd> Breaches, <kbd>G</kbd> <kbd>{goKey('directives')}</kbd> Directives, <kbd>G</kbd> <kbd>{goKey('signals')}</kbd> Signals. <kbd>[</kbd> and <kbd>]</kbd> tuck the panes away. <kbd>Q</kbd> opens me.</p>
      </>
    ),
  },
  {
    id: 'palette',
    question: 'How do I find something quickly?',
    words: ['find', 'search', 'jump', 'palette', 'command', 'cmd k', 'quick', 'quickly', 'look up'],
    body: (
      <>
        <p>Press <kbd>⌘K</kbd> anywhere. Type a few letters of a page, directive, breach or system, then <kbd>↵</kbd>.</p>
      </>
    ),
    actions: [{ kind: 'show', target: tour('jump'), label: 'Show me' }],
  },
  {
    id: 'debrief',
    question: 'What is the debrief?',
    words: ['debrief', 'replay', 'past', 'backtest', 'history', 'look back'],
    body: (
      <>
        <p>The <b>debrief</b> replays today's directives and refits over dispatches that already happened. It shows what they would have explained, and the gaps worth tuning.</p>
        <p>It looks back only. It never predicts.</p>
      </>
    ),
    actions: [go('debrief', '#/debrief')],
  },
  {
    id: 'projection',
    question: 'What is the projection built from?',
    words: ['projection', 'predict', 'prediction', 'future', 'ahead', 'next weeks', 'outlook'],
    body: (
      <>
        <p>The <b>projection</b> takes the patterns the debrief found and projects them over the next weeks: which systems, which causes, and when.</p>
      </>
    ),
    actions: [go('projection', '#/projection')],
  },
  {
    id: 'cast-diff',
    question: 'How is the debrief different from the projection?',
    words: ['different', 'difference', 'debrief projection'],
    body: (
      <>
        <p>The <b>debrief</b> looks back: what today's logic would have done to past dispatches.</p>
        <p>The <b>projection</b> looks ahead: what those same patterns suggest is coming.</p>
      </>
    ),
    actions: [go('debrief', '#/debrief'), go('projection', '#/projection')],
  },
  {
    id: 'pattern',
    question: 'What is a pattern?',
    words: ['pattern', 'patterns', 'repeat', 'cause', 'root cause'],
    body: (
      <>
        <p>A <b>pattern</b> is a root cause that keeps coming back: the same system, the same cause, at a rhythm you can see.</p>
        <p>Patterns found in the debrief become predictions in the projection.</p>
      </>
    ),
  },
  {
    id: 'refit',
    question: 'What is a refit?',
    words: ['refit', 'refits', 'planned', 'late', 'overdue', 'work'],
    body: (
      <>
        <p>A <b>refit</b> is planned work that's allowed to be chatty. Signals inside it are held back, not lost.</p>
        <p>A refit past its planned end turns <b>orange</b>. <kbd>M</kbd> plans the work for the picked one.</p>
      </>
    ),
    actions: [go('refits', '#/refits', tour('cw-list'))],
  },
  {
    id: 'journey',
    question: 'What is a journey?',
    words: ['journey', 'checkpoint', 'checkpoints', 'stage', 'stages', 'verdict'],
    body: (
      <>
        <p>Every breach's <b>journey</b> shows the checkpoints it passed on the way to an officer, and the evidence for each decision. The verdict sits at the top in one sentence.</p>
      </>
    ),
    actions: (page) => (page === 'breaches' ? [{ kind: 'show', target: tour('ic-journey'), label: 'Show me' }] : [go('breaches', '#/breaches', tour('ic-search'))]),
  },
  {
    id: 'hidden-signal',
    question: 'What happens to a hidden signal?',
    words: ['happens', 'hidden signal', 'lost', 'deleted', 'kept', 'where did'],
    body: (
      <>
        <p>It's kept. A hidden signal stays in the stream with the directive that hid it, so you can trace it on the Signals page.</p>
      </>
    ),
    actions: [go('signals', '#/signals', tour('al-feed'))],
  },
  {
    id: 'summon',
    question: 'How do I summon someone?',
    words: ['summon', 'summons', 'clearance', 'permission', 'scope', 'scopes', 'people', 'add someone'],
    body: (
      <>
        <p>On Clearance, press <kbd>N</kbd> for a new summons, then pick what they can see. Summonses not accepted yet say so in the list.</p>
      </>
    ),
    actions: [go('clearance', '#/clearance')],
  },
  {
    id: 'undo',
    question: 'Can I undo a change to clearance?',
    words: ['undo', 'revert', 'mistake', 'back'],
    body: (
      <>
        <p>Yes. Every save, summons and removal on Clearance ends in a toast with <b>Undo</b>.</p>
        <p>A directive decision can't be undone from the toast. Make the opposite decision, with a reason.</p>
      </>
    ),
  },
  {
    id: 'tour',
    question: 'Is there a tour of this page?',
    words: ['tour', 'walkthrough', 'show me around', 'guide', 'tutorial'],
    body: (page) =>
      briefFor(page)?.tour ? (
        <p>Yes. Press <kbd>?</kbd> and the page walks you through its parts, one at a time.</p>
      ) : (
        <p>Not for this page. Breaches, Signals, Refits and Directives have one: press <kbd>?</kbd> there. The Guide tab here covers the rest.</p>
      ),
    actions: (page) => (briefFor(page)?.tour ? [{ kind: 'tour' }] : []),
  },
  {
    id: 'here',
    question: 'What is this page for?',
    words: ['this page', 'here', 'where am i', 'what am i looking at', 'this screen'],
    body: (page) => {
      const brief = briefFor(page);
      return brief ? (
        <p>
          You're on <b>{brief.name}</b>. {brief.summary}
        </p>
      ) : (
        <p>This is the sign-in page.</p>
      );
    },
  },
  {
    id: 'theme',
    question: 'Can I use a light theme?',
    words: ['light', 'dark', 'theme', 'bright', 'mode'],
    body: <p>Yes. The sun and moon button at the foot of the sidebar switches it, and it remembers.</p>,
  },
];

// ---------- finding an answer ----------

const STOP = new Set('a an the is are do does i me my to of in on it this that what how why when where who can you for and or be with about'.split(' '));

const clean = (text: string) =>
  text
    .toLowerCase()
    .replace(/⌘/g, ' cmd ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** "directives" → "directive", so a plural still finds its entry. */
const stem = (word: string) => (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word);

/** How well each entry fits a question: a phrase scores 3, a word 1. */
function score(question: string) {
  const text = ` ${clean(question)} `;
  const words = new Set(clean(question).split(' ').filter((w) => !STOP.has(w)).map(stem));
  return HANDBOOK.map((entry) => {
    let points = 0;
    for (const word of entry.words) {
      if (word.includes(' ')) {
        if (text.includes(` ${word} `)) points += 3;
      } else if (words.has(stem(word))) points += 1;
    }
    // An exact suggestion, pressed or typed, is always its own answer.
    if (clean(entry.question) === clean(question)) points += 10;
    return { entry, points };
  }).filter((s) => s.points > 0);
}

export type Reply = { kind: 'answer'; entry: Entry } | { kind: 'unknown'; nearest: Entry[] };

export function answer(question: string, page: PageId): Reply {
  const ranked = score(question).sort((a, b) => b.points - a.points);
  if (ranked[0]) return { kind: 'answer', entry: ranked[0].entry };
  // Nothing fits: offer this page's questions, so the next try is one press away.
  const asks = briefFor(page)?.asks ?? [];
  const nearest = asks.map((q) => HANDBOOK.find((e) => e.question === q)).filter((e): e is Entry => !!e);
  return { kind: 'unknown', nearest: nearest.length ? nearest : HANDBOOK.slice(0, 3) };
}

export const entryById = (id: string) => HANDBOOK.find((e) => e.id === id);

export const resolve = <T,>(value: T | ((page: PageId) => T), page: PageId): T =>
  typeof value === 'function' ? (value as (page: PageId) => T)(page) : value;
