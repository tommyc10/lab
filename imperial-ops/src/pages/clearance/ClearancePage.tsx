/* The clearance page: who's been let in, and what each of them can see. A commander summons people
 * by their comm address and ticks the streams, sub-streams and crews they should
 * see; everything else stays out of their view.
 *
 * This file owns the page's state and wires the pieces together:
 *
 *   Sidebar        navigation (shared with the other pages)
 *   PeopleList     the list column: everyone, searchable by name, email or what they see
 *   PersonPane     the picked person: role, what they see (ScopePicker), history, removal
 *   SummonPane     a new summons: emails, role, what they'll see
 *   ChangeBar      floats over the pane while there's something to save
 *   ClearancePalette  on top when opened
 *
 * Changes are drafts until saved, one per person, so moving about the list loses nothing.
 * Every save, summons and removal ends in a toast with Undo, because clearance is the kind
 * of thing people get wrong by one click.
 *
 * Until the people and the streams land (hooks/useFetched), the list, a linked person and the picker are
 * shapes in their own layout. A summons can be started meanwhile; sending it waits, because an address is
 * checked against everyone already let in. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { PaneToggles } from '../../components/PaneToggles';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Word } from '../../components/Skeleton';
import { useFetched } from '../../hooks/useFetched';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
import { useTheme } from '../../hooks/useTheme';
import { navigate } from '../../lib/route';
import { ClearanceToast } from './components/common/ClearanceToast';
import { ChangeBar } from './components/common/ChangeBar';
import { blocks, checkAll } from './components/Summon/EmailField';
import { EMPTY_SUMMON, SummonPane, type SummonDraft } from './components/Summon/SummonPane';
import { ClearancePalette } from './components/Palette/ClearancePalette';
import { PeopleList, type Show } from './components/PeopleList/PeopleList';
import { PersonPane, PersonSkeleton } from './components/PersonPane/PersonPane';
import { ME } from './data/mockData';
import { useClearance } from './hooks/useClearance';
import { findPeople, isDirty, sortPeople, splitEmails } from './model/people';
import { coveredCrews, difference, names, plural } from './model/scopes';
import type { Person } from './model/types';
import './ClearancePage.css';

const inShow = (person: Person, show: Show) => show === 'everyone' || (show === 'summoned' ? person.status === 'summoned' : person.role === 'commander');

/** Who there is to show while the people are on their way. */
const NOBODY: Person[] = [];

export function ClearancePage({ initialId }: { /** Open on this person, or "summon" for a new summons. */ initialId?: string }) {
  const clearance = useClearance();
  const ready = useFetched('clearance');
  const people = ready ? clearance.people : NOBODY;
  const { drafts } = clearance;
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<Show>('everyone');
  const [selectedId, setSelectedId] = useState<string | null>(initialId && initialId !== 'summon' ? initialId : null);
  const [summoning, setSummoning] = useState(initialId === 'summon');
  const [summon, setSummon] = useState<SummonDraft>(EMPTY_SUMMON);
  // How the pane's content was asked for: picked with the pointer, it rises in; from the keyboard, it's simply there.
  const [via, setVia] = useState<'key' | 'pointer'>('key');
  const [arrived, setArrived] = useState<Set<string>>(() => new Set());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(false);
  const [hideList, setHideList] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);
  const searchRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // The search first, so the tabs' counts describe what it found.
  const found = useMemo(() => findPeople(sortPeople(people), query), [people, query]);
  const counts = { everyone: found.length, summoned: found.filter((m) => inShow(m.person, 'summoned')).length, commanders: found.filter((m) => inShow(m.person, 'commanders')).length };
  const matches = found.filter((m) => inShow(m.person, show));

  const selected = summoning ? null : (people.find((p) => p.id === selectedId) ?? null);
  const draft = selected ? clearance.draftOf(selected) : null;
  const dirty = !!selected && isDirty(selected, drafts[selected.id]);
  const edited = new Set(people.filter((p) => isDirty(p, drafts[p.id])).map((p) => p.id));

  // Keep the address in step, without adding a Back step for every J and K. A linked person keeps
  // their place in it while the people are on their way.
  const openId = ready ? selected?.id : selectedId;
  useEffect(() => {
    navigate(`#/clearance${summoning ? '/summon' : openId ? `/${openId}` : ''}`, true);
  }, [summoning, openId]);

  // A new person or summons starts at the top of the pane, with its row in sight in the list (a
  // linked person's, once it lands).
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [selectedId, summoning]);
  useEffect(() => {
    rootRef.current?.querySelector('.ac-row[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [ready, selectedId, summoning]);

  // A summons opens with the cursor in the email field.
  useEffect(() => {
    if (summoning) emailRef.current?.focus();
  }, [summoning]);

  const pick = (person: Person, how: 'key' | 'pointer') => {
    setVia(how);
    setSummoning(false);
    setSelectedId(person.id);
  };

  /** Move the selection up or down the list. */
  const move = (step: number) => {
    const ids = matches.map((m) => m.person.id);
    const at = ids.indexOf(selected?.id ?? '');
    const next = at < 0 ? ids[step > 0 ? 0 : ids.length - 1] : ids[Math.min(ids.length - 1, Math.max(0, at + step))];
    const person = people.find((p) => p.id === next);
    if (person) pick(person, 'key');
  };

  const startSummon = (how: 'key' | 'pointer') => {
    setVia(how);
    setSummoning(true);
  };

  // ---------- the summons ----------

  // What's typed but not yet a chip counts too: ⌘↵ straight after typing an address sends it.
  const allEmails = [...summon.emails, ...splitEmails(summon.text).filter((e) => !summon.emails.some((x) => x.toLowerCase() === e.toLowerCase()))];
  const checked = checkAll(allEmails, people);
  const sendable = checked.filter((c) => c.check.kind === 'ok').map((c) => c.email);
  const broken = checked.filter((c) => blocks(c.check)).length;
  const readyToSend = ready && sendable.length > 0 && broken === 0 && summon.grants.length > 0;

  const send = () => {
    if (!readyToSend) return;
    const added = clearance.summon(sendable, { role: summon.role, grants: summon.grants });
    setSummon(EMPTY_SUMMON);
    setSummoning(false);
    setQuery('');
    if (!added.every((p) => inShow(p, show))) setShow('everyone');
    setArrived(new Set(added.map((p) => p.id)));
    setVia('key');
    setSelectedId(added[0]!.id);
    toast.custom((id) => (
      <ClearanceToast
        title={added.length === 1 ? `Summons sent to ${added[0]!.email}` : `Summonses sent to ${added.length} officers`}
        sub="They show as signed in once they accept"
        onUndo={() => {
          clearance.withdraw(added);
          setSelectedId(null);
          toast.dismiss(id);
        }}
      />
    ));
  };

  const summonNote: ReactNode =
    !allEmails.length ? (
      'Add a comm address to summon someone.'
    ) : broken ? (
      <>Fix or remove {broken === 1 ? 'the address' : `${broken} addresses`} marked in red to send.</>
    ) : !sendable.length ? (
      'Everyone in the list already has clearance.'
    ) : !summon.grants.length ? (
      <>Tick what {sendable.length === 1 ? 'they' : `these ${sendable.length} officers`} should see.</>
    ) : (
      <>
        Summon <strong>{plural(sendable.length, 'officer')}</strong>
        {summon.role === 'commander' ? ' as commanders' : ''}, to see <strong>{plural(coveredCrews(summon.grants).size, 'crew')}</strong>.
      </>
    );

  // ---------- a person ----------

  const saveSelected = () => {
    if (!selected || !dirty) return;
    const person = selected;
    const saved = clearance.save(person);
    if (!saved) return;
    toast.custom((id) => (
      <ClearanceToast
        title={`${person.name}’s clearance saved`}
        sub={saved.text}
        onUndo={() => {
          saved.undo();
          toast.dismiss(id);
        }}
      />
    ));
  };

  const removeSelected = () => {
    if (!selected || selected.id === ME) return;
    const person = selected;
    const ids = matches.map((m) => m.person.id);
    const at = ids.indexOf(person.id);
    const restore = clearance.remove(person);
    setSelectedId(ids[at + 1] ?? ids[at - 1] ?? null);
    toast.custom((id) => (
      <ClearanceToast
        title={person.status === 'summoned' ? `Summons to ${person.email} withdrawn` : `${person.name}’s clearance removed`}
        sub={person.status === 'summoned' ? 'Their link no longer works' : 'They’ve been signed out'}
        onUndo={() => {
          restore();
          setSelectedId(person.id);
          toast.dismiss(id);
        }}
      />
    ));
  };

  const resend = (person: Person) =>
    toast.custom(() => <ClearanceToast title={`Summons sent again to ${person.email}`} sub="The link in the earlier email stops working" />);

  const changeNote = selected && draft ? <ChangeNote before={selected} after={draft} /> : null;

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((open) => !open),
    onSubmit: summoning ? send : dirty ? saveSelected : undefined,
    keys: {
      j: () => move(1),
      ArrowDown: () => move(1),
      k: () => move(-1),
      ArrowUp: () => move(-1),
      '/': () => searchRef.current?.focus(),
      n: () => startSummon('key'),
      '[': () => setHideSide((hidden) => !hidden),
      ']': () => setHideList((hidden) => !hidden),
      // Esc steps back: out of the summons (its draft stays), or puts the person away.
      ...(summoning ? { Escape: () => setSummoning(false) } : selected ? { Escape: () => setSelectedId(null) } : {}),
    },
  });

  const summonedCount = people.filter((p) => p.status === 'summoned').length;
  const bar = summoning || dirty;

  return (
    <div className="mn ac" ref={rootRef} data-hide-side={hideSide || undefined} data-hide-list={hideList || undefined}>
      <Sidebar hidden={hideSide} page="clearance" onOpenPalette={() => setPaletteOpen(true)} theme={theme} onToggleTheme={toggleTheme} />

      <PeopleList
        hidden={hideList}
        loading={!ready}
        matches={matches}
        counts={counts}
        show={show}
        onShow={setShow}
        selectedId={selected?.id ?? null}
        summoning={summoning}
        edited={edited}
        arrived={arrived}
        onPick={(person) => pick(person, 'pointer')}
        onSummon={startSummon}
        query={query}
        onQuery={setQuery}
        searchRef={searchRef}
      />

      <section className="mn-detail ac-pane">
        <div className="ac-top">
          <PaneToggles
            hideSide={hideSide}
            hideList={hideList}
            onToggleSide={() => setHideSide((hidden) => !hidden)}
            onToggleList={() => setHideList((hidden) => !hidden)}
            listLabel="Officer list"
          />
          <span className="ac-top-note mn-truncate">
            {ready ? (
              <>
                {plural(people.length - summonedCount, 'officer')} reporting
                {summonedCount > 0 && <> · {plural(summonedCount, 'summons', 'summonses')} waiting</>}
              </>
            ) : (
              <Word w={238} />
            )}
          </span>
        </div>

        {!ready && (
          <span className="mn-sr" role="status">
            Fetching who has clearance…
          </span>
        )}
        <div className="ac-scroll" ref={scrollRef} data-bar={bar || undefined} aria-busy={!ready}>
          {summoning ? (
            <SummonPane
              loading={!ready}
              draft={summon}
              onDraft={(patch) => setSummon((d) => ({ ...d, ...patch }))}
              people={people}
              onOpen={(person) => pick(person, 'pointer')}
              emailRef={emailRef}
              animate={via === 'pointer'}
            />
          ) : !ready && selectedId ? (
            <PersonSkeleton isMe={selectedId === ME} />
          ) : selected && draft ? (
            <PersonPane
              key={selected.id}
              person={selected}
              draft={draft}
              onEdit={(patch) => clearance.edit(selected, patch)}
              others={people.filter((p) => p.id !== selected.id)}
              isMe={selected.id === ME}
              onResend={() => resend(selected)}
              onRemove={removeSelected}
              animate={via === 'pointer'}
            />
          ) : (
            <div className="ac-blank">
              <p>Pick someone to see what they can clearance, and change it.</p>
              <button className="mn-btn" data-variant="primary" onClick={(e) => startSummon(e.detail > 0 ? 'pointer' : 'key')}>
                <UserPlus size={15} />
                Summon officers
                <kbd>N</kbd>
              </button>
            </div>
          )}
        </div>

        {summoning ? (
          <ChangeBar
            cancel="Discard"
            onCancel={() => {
              setSummon(EMPTY_SUMMON);
              setSummoning(false);
            }}
            submit={sendable.length > 1 ? `Send ${sendable.length} summonses` : 'Send summons'}
            onSubmit={send}
            ready={readyToSend}
          >
            {summonNote}
          </ChangeBar>
        ) : (
          dirty &&
          selected && (
            <ChangeBar cancel="Discard" onCancel={() => clearance.discard(selected.id)} submit="Save changes" onSubmit={saveSelected} ready>
              {changeNote}
            </ChangeBar>
          )
        )}
      </section>

      <ClearancePalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        people={sortPeople(people)}
        onSelect={(person) => pick(person, 'key')}
        onSummon={() => startSummon('key')}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    </div>
  );
}

/** What saving would do, in one sentence: "Adds Superlaser; removes Reactor Core and 2 more." */
function ChangeNote({ before, after }: { before: Person; after: { role: Person['role']; grants: string[] } }) {
  const { added, removed } = difference(before.grants, after.grants);
  const parts: { verb: string; what?: string }[] = [];
  if (after.role !== before.role) parts.push({ verb: after.role === 'commander' ? 'makes them a commander' : 'makes them an officer' });
  if (added.length) parts.push({ verb: 'adds', what: names(added) });
  if (removed.length) parts.push({ verb: 'removes', what: names(removed) });
  return (
    <>
      {parts.map(({ verb, what }, i) => (
        <span key={verb}>
          {i ? '; ' : ''}
          {i ? verb : verb[0]!.toUpperCase() + verb.slice(1)}
          {what && (
            <>
              {' '}
              <strong>{what}</strong>
            </>
          )}
        </span>
      ))}
      .
    </>
  );
}
