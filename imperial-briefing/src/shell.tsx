import { Footprints, LayoutGrid, Network, MapPin, Menu, MessageSquare, Moon, ScanLine, Search, Siren, SquarePen, Sun, X, type LucideIcon } from 'lucide-react'
import { ALL, pageOf } from './brain'
import { Mark } from './chart'
import { removeChat, useChats } from './chats'
import { Link, go } from './router'

export const SERVICE_ICON: Record<string, LucideIcon> = { droid: ScanLine, backup: Siren, walker: Footprints, troops: MapPin }

export function Sidebar({ path, open, close, light, setLight, search }: { path: string; open: boolean; close: () => void; light: boolean; setLight: (l: boolean) => void; search: () => void }) {
  const chats = useChats().filter((c) => c.msgs.length)
  return (
    <>
      <aside className="side" data-open={open || undefined} onClick={(e) => { if ((e.target as Element).closest('a')) close() }}>
        <div className="side-top">
          <Link className="brand" to="/"><Mark /><span>Imperial Army</span></Link>
          <button className="bs-icon-btn" aria-label={light ? 'Dark theme' : 'Light theme'} onClick={() => setLight(!light)}>{light ? <Moon /> : <Sun />}</button>
          <button className="bs-icon-btn shut" aria-label="Close menu" onClick={close}><X /></button>
        </div>
        <Link className="bs-btn new" to="/"><SquarePen />New chat<span className="bs-kbd">N</span></Link>
        <button className="bs-btn find" data-variant="ghost" onClick={() => { close(); search() }}><Search />Search<span className="bs-kbd">⌘K</span></button>
        <nav className="bs-nav" aria-label="Services">
          <div className="side-label"><span>Services</span><Link className="bs-link" to="/services"><LayoutGrid size={12} />All</Link></div>
          <Link className="bs-nav-item" to="/connections" aria-current={path === '/connections' ? 'page' : undefined}><Network /><span className="bs-truncate">How they connect</span></Link>
          {ALL.map((s) => {
            const Icon = SERVICE_ICON[s.id]
            return (
              <div className="side-row" key={s.id}>
                <Link className="bs-nav-item" to={pageOf(s.id)} aria-current={path === pageOf(s.id) ? 'page' : undefined}>
                  <Icon /><span className="bs-truncate">{s.name}</span>
                  <span className="bs-dot" data-status={s.stage === 'Pilot' ? 'inactive' : 'active'} data-hollow={s.stage === 'Rolling out' || undefined} title={s.stage} />
                </Link>
                <button className="bs-icon-btn row-act" aria-label={`Ask about ${s.name}`} title={`Ask about ${s.name}`} onClick={() => { go(`/?about=${s.id}`); close() }}><MessageSquare /></button>
              </div>
            )
          })}
        </nav>
        <nav className="bs-nav recent" aria-label="Recent chats">
          <div className="side-label"><span>Recent</span></div>
          {chats.map((c) => (
            <div className="side-row" key={c.id}>
              <Link className="bs-nav-item" to={`/chat/${c.id}`} aria-current={path === `/chat/${c.id}` ? 'page' : undefined}><span className="bs-truncate">{c.title}</span></Link>
              <button className="bs-icon-btn row-act" aria-label={`Delete “${c.title}”`} onClick={() => { removeChat(c.id); if (path === `/chat/${c.id}`) go('/') }}><X /></button>
            </div>
          ))}
          {!chats.length && <p className="bs-meta side-empty">Questions you ask will be kept here, on this computer.</p>}
        </nav>
        <p className="bs-meta side-foot">Imperial Army Digital Services. A mock site: every service, number and answer is made up.</p>
      </aside>
      <div className="scrim" data-open={open || undefined} onClick={close} aria-hidden />
    </>
  )
}

export function TopBar({ openMenu, title }: { openMenu: () => void; title: string }) {
  return (
    <header className="top">
      <button className="bs-icon-btn" aria-label="Open menu" onClick={openMenu}><Menu /></button>
      <span className="bs-truncate">{title}</span>
      <Link className="bs-icon-btn" to="/" aria-label="New chat"><SquarePen /></Link>
    </header>
  )
}
