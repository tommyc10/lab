import { ArrowUp, Check, ChevronDown, Copy, CornerDownRight, LayoutGrid } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ALL, STARTERS, byId } from './brain'
import { LIFTS, REGIONS, STATE, inTransit } from './deployments'
import { SERVICES } from './services'
import { BlockView } from './blocks'
import { Mark } from './chart'
import { ask, isFresh, newChat, setScope as saveScope, settle, useChats, type Msg } from './chats'
import { Link, go } from './router'
import { SERVICE_ICON } from './shell'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** When each piece of a finished answer starts to arrive: gaps that shrink, capped, so it reads as one wave. */
const WAVE = [0, 50, 90, 120]
const at = (i: number) => ({ transitionDelay: `${WAVE[Math.max(0, Math.min(i, WAVE.length - 1))]}ms` })

export function ChatPage({ id, search }: { id?: string; search: string }) {
  const chats = useChats()
  const chat = id ? chats.find((c) => c.id === id) : undefined
  const [draftScope, setDraftScope] = useState<string | undefined>()
  useEffect(() => { setDraftScope(new URLSearchParams(search).get('about') ?? undefined) }, [search])

  const scope = chat ? chat.scope : draftScope
  const setScope = (s?: string) => (chat ? saveScope(chat.id, s) : setDraftScope(s))
  function send(q: string) {
    if (chat) return ask(chat.id, q)
    const c = newChat(scope)
    ask(c.id, q)
    go(`/chat/${c.id}`)
  }

  if (id && !chat) return <div className="hello"><div className="bs-empty">This chat is not on this computer. <Link className="bs-link" to="/">Start a new one</Link></div></div>
  if (!chat || !chat.msgs.length) return <Hello scope={scope} setScope={setScope} send={send} />
  return <Thread msgs={chat.msgs} scope={scope} setScope={setScope} send={send} />
}

function Hello({ scope, setScope, send }: { scope?: string; setScope: (s?: string) => void; send: (q: string) => void }) {
  const about = scope && byId(scope)
  return (
    <div className="hello">
      <div className="hello-in">
        <span className="hello-mark"><Mark /></span>
        <h1 className="bs-title">{about ? `Ask about ${about.name}` : 'What do you want to know?'}</h1>
        <p className="bs-lead">{about ? about.pitch : 'Ask how any Army service works, what happens when part of it fails, or where troops are deployed.'}</p>
        <Composer send={send} scope={scope} setScope={setScope} autoFocus />
        {!about && <Today send={send} />}
        <ul className="starters">
          {(about ? startersFor(about.id) : STARTERS).map((s) => (
            <li key={s.q}><button className="bs-card" onClick={() => send(s.q)}><b>{s.q}</b><span className="bs-meta">{s.hint}</span></button></li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Three things worth knowing today, each one a question away. */
function Today({ send }: { send: (q: string) => void }) {
  const short = REGIONS.filter((r) => r.needed > r.troopers).sort((a, b) => (b.needed - b.troopers) / b.needed - (a.needed - a.troopers) / a.needed)
  const moving = LIFTS.filter(inTransit)
  const rolling = SERVICES.find((s) => s.stage === 'Rolling out') ?? SERVICES[0]
  const items = [
    { status: 'warning', n: String(short.length), label: 'regions short', hint: `${short[0].name} is ${STATE[short[0].status].toLowerCase()}`, q: 'Which regions are running short?' },
    { status: 'active', n: String(moving.length), label: 'lifts in transit', hint: `${moving.reduce((a, l) => a + l.troopers, 0).toLocaleString('en-GB')} troopers moving`, q: 'Show me every lift this week' },
    { status: 'waiting', n: rolling.name, label: '', hint: rolling.rollout, q: `Is ${rolling.name} live?` },
  ]
  return (
    <div className="now" aria-label="Today">
      <span className="bs-meta strip-label">Today</span>
      {items.map((x) => (
        <button key={x.q} className="now-item" onClick={() => send(x.q)}>
          <span className="bs-dot" data-status={x.status} data-hollow={x.status === 'waiting' || undefined} />
          <span><b>{x.n}</b>{x.label && ` ${x.label}`}<span className="bs-meta"> · {x.hint}</span></span>
        </button>
      ))}
    </div>
  )
}

function startersFor(id: string) {
  const s = byId(id)
  if (id === 'troops') return [
    { q: 'How do troopers get deployed?', hint: 'From the academy to a patrol' },
    { q: 'Which regions are running short?', hint: 'Troopers needed, by region' },
    { q: 'Show me every lift this week', hint: 'Ships in transit and planned' },
    { q: 'What is happening on Ferrix?', hint: 'The region under most strain' },
  ]
  return [
    { q: `How does ${s.name} work?`, hint: 'Watch it from start to finish' },
    { q: `What if the ${s.parts[1].name.toLowerCase()} stops?`, hint: 'What breaks, and what keeps going' },
    { q: 'Which parts does it use?', hint: `${s.parts.length} parts, each with one job` },
    { q: s.questions[0].q, hint: 'From the briefing' },
  ]
}

function Thread({ msgs, scope, setScope, send }: { msgs: Msg[]; scope?: string; setScope: (s?: string) => void; send: (q: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const last = msgs.length - 1

  // Follow the answer as it is written, unless the reader has scrolled up to look at something.
  // Never past the answer's first line, so the pictures land below the words that introduce them.
  // A line of text follows at once; a picture arriving glides, so the reader can see where it went.
  useEffect(() => {
    const onScroll = () => { stick.current = innerHeight + scrollY > document.documentElement.scrollHeight - 160 }
    addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(() => {
      if (!stick.current) return
      const end = document.documentElement.scrollHeight - innerHeight
      const head = box.current!.lastElementChild
      const bar = document.querySelector('.top')?.getBoundingClientRect().height ?? 0
      const top = head ? Math.min(end, scrollY + head.getBoundingClientRect().top - bar - 24) : end
      if (top <= scrollY) return
      scrollTo({ top, behavior: top - scrollY > 120 && !calm() ? 'smooth' : 'instant' })
    })
    ro.observe(box.current!)
    return () => { removeEventListener('scroll', onScroll); ro.disconnect() }
  }, [])
  useLayoutEffect(() => { stick.current = true; scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }) }, [msgs.length])

  return (
    <div className="chat">
      <div className="thread" ref={box}>
        {msgs.map((m, i) => m.role === 'user'
          ? <Question key={m.id} text={m.text} enter={!!msgs[i + 1] && isFresh(msgs[i + 1].id)} />
          : <Answer key={m.id} m={m} last={i === last} onAsk={send} />)}
      </div>
      <div className="dock">
        <div className="dock-in">
          <Composer send={send} scope={scope} setScope={setScope} up autoFocus />
          <p className="bs-meta note">Answers come from the made-up briefings on this site.</p>
        </div>
      </div>
    </div>
  )
}

/** Only a question just asked arrives. Opening an old chat shows it as it is. */
function Question({ text, enter }: { text: string; enter: boolean }) {
  const [arrive] = useState(enter)
  return <div className="msg user" data-enter={arrive || undefined}><p>{text}</p></div>
}

function Answer({ m, last, onAsk }: { m: Msg; last: boolean; onAsk: (q: string) => void }) {
  const words = m.text.split(' ')
  const [enter] = useState(() => isFresh(m.id))
  const typed = enter && !calm()
  const [phase, setPhase] = useState<'think' | 'type' | 'done'>(typed ? 'think' : 'done')
  const [n, setN] = useState(typed ? 0 : words.length)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (phase === 'think') { const t = setTimeout(() => setPhase('type'), 700); return () => clearTimeout(t) }
    if (phase === 'type') {
      const t = setInterval(() => setN((k) => {
        if (k + 2 >= words.length) { clearInterval(t); setPhase('done'); settle(m.id); return words.length }
        return k + 2
      }), 28)
      return () => clearInterval(t)
    }
  }, [phase])
  useEffect(() => () => { settle(m.id) }, [])

  // As the answer settles, the first picture leads, the rest follow smaller, the sources fade in
  // place and the follow-ups come last. Only for an answer written out just now.
  const r = m.reply!
  const n0 = r.blocks.length
  const enterAs = (cls: string, i: number) => (enter ? { className: cls, style: at(i) } : {})
  return (
    <div className="msg bot" data-enter={enter || undefined}>
      <span className="avatar"><Mark /></span>
      <div className="body">
        {phase === 'think'
          ? <p className="thinking">{m.note ?? 'Reading the briefings'}…</p>
          : <p className="text">{words.slice(0, n).join(' ')}{phase === 'type' && <span className="caret" />}</p>}
        {phase === 'done' && (
          <>
            {r.blocks.map((b, i) => <div key={i} {...enterAs(i ? 'arrive-sm' : 'bs-arrive', i)}><BlockView b={b} onAsk={onAsk} /></div>)}
            <div className={`meta-row ${enter ? 'arrive-fade' : ''}`} style={enter ? at(n0 - 1) : undefined}>
              {r.sources.map((s) => <Link key={s.label} className="source" to={s.to}>{s.label}</Link>)}
              <button className="bs-icon-btn" aria-label="Copy answer" onClick={() => { navigator.clipboard?.writeText(m.text); setCopied(true); setTimeout(() => setCopied(false), 1400) }}>{copied ? <Check /> : <Copy />}</button>
            </div>
            {last && r.follow.length > 0 && (
              <ul className={`follow ${enter ? 'arrive-sm' : ''}`} style={enter ? at(n0) : undefined}>
                {r.follow.map((f) => <li key={f}><button onClick={() => onAsk(f)}><CornerDownRight size={14} />{f}</button></li>)}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export function Composer({ send, scope, setScope, up, autoFocus, placeholder }: { send: (q: string) => void; scope?: string; setScope?: (s?: string) => void; up?: boolean; autoFocus?: boolean; placeholder?: string }) {
  const [text, setText] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => { const a = area.current!; a.style.height = 'auto'; a.style.height = `${Math.min(a.scrollHeight, 200)}px` }, [text])
  useEffect(() => {
    if (autoFocus && matchMedia('(pointer: fine)').matches) area.current!.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key !== '/' || (e.target as Element).closest('input, textarea')) return
      e.preventDefault(); area.current!.focus()
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  const go = () => { const q = text.trim(); if (q) { send(q); setText('') } }
  const about = scope && byId(scope)
  return (
    <form className="composer" onSubmit={(e) => { e.preventDefault(); go() }}>
      <textarea ref={area} rows={1} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question"
        placeholder={placeholder ?? (about ? `Ask about ${about.name}…` : 'Ask about a service, a part or a region…')}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go() } }} />
      <div className="composer-row">
        {setScope ? <ScopePicker scope={scope} setScope={setScope} up={up} /> : <span />}
        <span className="composer-end">
          <span className="bs-meta hint-keys"><span className="bs-kbd">↵</span> to send</span>
          <button className="bs-btn send" data-variant="primary" disabled={!text.trim()} aria-label="Send"><ArrowUp /></button>
        </span>
      </div>
    </form>
  )
}

function ScopePicker({ scope, setScope, up }: { scope?: string; setScope: (s?: string) => void; up?: boolean }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current!.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (root.current!.contains(document.activeElement)) trigger.current!.focus()
      setOpen(false)
    }
    addEventListener('pointerdown', away); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc) }
  }, [open])
  const Icon = scope ? SERVICE_ICON[scope] : LayoutGrid
  return (
    <div className="scope" ref={root}>
      <button ref={trigger} type="button" className="bs-btn" data-variant="ghost" data-size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon />{scope ? byId(scope).name : 'All services'}<ChevronDown className="chev" />
      </button>
      {/* Always mounted, so opening and closing are transitions that can turn around halfway. */}
      <div className="bs-menu scope-menu" role="menu" data-up={up || undefined} data-open={open || undefined} inert={!open}>
        {[undefined, ...ALL.map((s) => s.id)].map((id) => {
          const I = id ? SERVICE_ICON[id] : LayoutGrid
          return (
            <button key={id ?? 'all'} type="button" role="menuitemradio" aria-checked={scope === id} className="bs-menu-item" onClick={() => { setScope(id); setOpen(false); trigger.current!.focus() }}>
              <I />{id ? byId(id).name : 'All services'}{scope === id && <Check className="menu-tick" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** On a service or the troops page: a question box that starts a chat about it. */
export function AskBar({ about }: { about: string }) {
  const s = byId(about)
  return (
    <div className="askbar">
      <Composer send={(q) => { const c = newChat(about); ask(c.id, q); go(`/chat/${c.id}`) }} placeholder={`Ask about ${s.name}…`} />
    </div>
  )
}
