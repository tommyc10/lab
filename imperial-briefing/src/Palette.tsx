import { CornerDownLeft, CornerDownRight, LayoutGrid, MapPin, Network, MessageSquare, Search, SquarePen, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ALL, ASK, STARTERS, pageOf } from './brain'
import { ask, newChat, useChats } from './chats'
import { REGIONS, STATE } from './deployments'
import { go } from './router'
import { SERVICE_ICON } from './shell'

type Item = { group: string; label: string; hint?: string; icon: LucideIcon; run: () => void }

const start = (q: string, scope?: string) => { const c = newChat(scope); ask(c.id, q); go(`/chat/${c.id}`) }

/** ⌘K: jump to a service, a region or a past chat, or ask anything straight from here. */
export function Palette({ open, close }: { open: boolean; close: () => void }) {
  const chats = useChats()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const list = useRef<HTMLDivElement>(null)

  const all = useMemo<Item[]>(() => [
    { group: 'Go to', label: 'New chat', icon: SquarePen, run: () => go('/') },
    { group: 'Go to', label: 'All services', icon: LayoutGrid, run: () => go('/services') },
    { group: 'Go to', label: 'How the services connect', hint: 'Map of every link', icon: Network, run: () => go('/connections') },
    ...ALL.map((s) => ({ group: 'Services', label: s.name, hint: s.rollout, icon: SERVICE_ICON[s.id], run: () => go(pageOf(s.id)) })),
    ...chats.filter((c) => c.msgs.length).map((c) => ({ group: 'Recent chats', label: c.title, icon: MessageSquare, run: () => go(`/chat/${c.id}`) })),
    ...REGIONS.map((r) => ({ group: 'Regions', label: r.name, hint: `${r.garrison} · ${STATE[r.status]}`, icon: MapPin, run: () => start(`What is happening on ${r.name}?`) })),
    ...STARTERS.map((x) => ({ group: 'Questions', label: x.q, icon: CornerDownRight, run: () => start(x.q) })),
    ...ALL.flatMap((s) => s.scenarios.slice(1).map((sc) => ({ group: 'Questions', label: ASK[sc.id], hint: s.name, icon: CornerDownRight, run: () => start(ASK[sc.id], s.id) }))),
  ], [chats])

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return all.filter((x) => x.group !== 'Questions' && x.group !== 'Regions' || x.label === STARTERS[0].q).slice(0, 14)
    const words = t.split(/\s+/)
    const score = (x: Item) => (x.label.toLowerCase().startsWith(t) ? 0 : words.every((w) => x.label.toLowerCase().includes(w)) ? 1 : 2)
    const hits = all.filter((x) => words.every((w) => `${x.label} ${x.hint ?? ''} ${x.group}`.toLowerCase().includes(w)))
      .map((x, i) => ({ x, i, s: score(x) })).sort((a, b) => a.s - b.s || a.i - b.i).map((h) => h.x).slice(0, 12)
    const asking: Item = { group: 'Ask', label: q.trim(), hint: 'New chat', icon: CornerDownLeft, run: () => start(q.trim()) }
    return words.length >= 3 || !hits.length ? [asking, ...hits] : [...hits, asking]
  }, [q, all])

  useEffect(() => { if (open) { setQ(''); setAt(0) } }, [open])
  useEffect(() => setAt(0), [q])
  useLayoutEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [at])

  if (!open) return null
  const run = (x?: Item) => { if (x) { close(); x.run() } }
  let last = ''
  return (
    <div className="pal-scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search">
        <label className="pal-in">
          <Search />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services, regions and chats, or ask a question" aria-label="Search"
            role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={`pal-${at}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setAt((at + 1) % shown.length) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at - 1 + shown.length) % shown.length) }
              else if (e.key === 'Enter') { e.preventDefault(); run(shown[at]) }
              else if (e.key === 'Escape') { e.preventDefault(); close() }
            }} />
          <span className="bs-kbd">esc</span>
        </label>
        <div className="pal-list" id="pal-list" role="listbox" ref={list}>
          {shown.map((x, i) => {
            const head = x.group !== last ? (last = x.group) : null
            return (
              <div key={x.group + x.label + i}>
                {head && <div className="pal-group">{head}</div>}
                <div id={`pal-${i}`} role="option" aria-selected={i === at} className="pal-item" onPointerMove={() => i !== at && setAt(i)} onClick={() => run(x)}>
                  <x.icon />
                  <span className="bs-truncate">{x.group === 'Ask' ? <>Ask “{x.label}”</> : x.label}</span>
                  {x.hint && <span className="bs-meta bs-truncate">{x.hint}</span>}
                  {i === at && <CornerDownLeft className="pal-enter" />}
                </div>
              </div>
            )
          })}
        </div>
        <div className="pal-foot bs-meta"><span><span className="bs-kbd">↑</span><span className="bs-kbd">↓</span> to move</span><span><span className="bs-kbd">↵</span> to open</span></div>
      </div>
    </div>
  )
}
