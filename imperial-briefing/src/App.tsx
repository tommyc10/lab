import { useEffect, useState } from 'react'
import { AskBar, ChatPage } from './Chat'
import { Hub } from './Hub'
import { Link, go, usePath } from './router'
import { ServicePage } from './ServicePage'
import { SERVICES } from './services'
import { useChats } from './chats'
import { Sidebar, TopBar } from './shell'
import { Troops } from './Troops'
import { Palette } from './Palette'
import { ConnectPage } from './Connect'

function page(path: string, search: string, chatTitle?: string) {
  if (path === '/' || path === '') return { key: 'chat', title: 'New chat', body: <ChatPage search={search} /> }
  if (path.startsWith('/chat/')) return { key: 'chat', title: chatTitle ?? 'Chat', body: <ChatPage id={path.slice(6)} search={search} /> }
  if (path === '/services') return { key: path, title: 'All services', body: <Hub /> }
  if (path === '/connections') return { key: path, title: 'How the services connect', body: <ConnectPage /> }
  if (path === '/troops') return { key: path, title: 'Troop deployments', body: <Troops />, about: 'troops' }
  const s = SERVICES.find((x) => path === `/services/${x.id}`)
  if (s) return { key: path, title: s.name, body: <ServicePage service={s} />, about: s.id }
  return { key: path, title: 'Not found', body: <div className="hello"><div className="bs-empty">There is no page here. <Link className="bs-link" to="/">Ask a question instead</Link></div></div> }
}

export function App() {
  const { path, search } = usePath()
  const chats = useChats()
  const [light, setLight] = useState(document.documentElement.dataset.theme === 'light')
  const [menu, setMenu] = useState(false)
  const [pal, setPal] = useState(false)
  const p = page(path, search, chats.find((c) => path === `/chat/${c.id}`)?.title)
  useEffect(() => { document.title = `${p.title} · Imperial Army` }, [p.title])
  useEffect(() => { const t = light ? 'light' : 'dark'; document.documentElement.dataset.theme = t; localStorage.setItem('theme', t) }, [light])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setPal((o) => !o); return }
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest('input, textarea, [contenteditable]')) return
      e.preventDefault(); go('/')
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  return (
    <>
      <Sidebar path={path} open={menu} close={() => setMenu(false)} light={light} setLight={setLight} search={() => setPal(true)} />
      <Palette open={pal} close={() => setPal(false)} />
      <div className="main" data-chat={p.key === 'chat' || undefined}>
        <TopBar openMenu={() => setMenu(true)} title={p.title} />
        <main key={p.key}>{p.body}</main>
        {p.about && <AskBar key={p.about} about={p.about} />}
      </div>
    </>
  )
}
