import { useSyncExternalStore } from 'react'
import { think, thinking, type Context, type Reply } from './brain'

// Conversations live in this browser only. A message is "fresh" while it is still being
// written out on screen; that is not saved, so a reload shows every answer whole.

export type Msg = { id: string; role: 'user' | 'bot'; text: string; reply?: Reply; note?: string }
export type Chat = { id: string; title: string; at: number; scope?: string; ctx: Context; msgs: Msg[] }

const KEY = 'briefing-chats'
let chats: Chat[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } })()
const subs = new Set<() => void>()
const fresh = new Set<string>()
const rid = () => Math.random().toString(36).slice(2, 10)

function emit() {
  localStorage.setItem(KEY, JSON.stringify(chats))
  subs.forEach((f) => f())
}
function put(c: Chat) {
  chats = [c, ...chats.filter((x) => x.id !== c.id)]
  emit()
}

export const useChats = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => chats)
export const isFresh = (id: string) => fresh.has(id)
export const settle = (id: string) => fresh.delete(id)

export function newChat(scope?: string): Chat {
  const c: Chat = { id: rid(), title: 'New chat', at: Date.now(), scope, ctx: {}, msgs: [] }
  put(c)
  return c
}

export function ask(id: string, q: string) {
  const c = chats.find((x) => x.id === id)!
  const reply = think(q, c.ctx, c.scope)
  const bot: Msg = { id: rid(), role: 'bot', text: reply.text, reply, note: thinking(q, c.ctx, c.scope) }
  fresh.add(bot.id)
  put({
    ...c, at: Date.now(), ctx: reply.about,
    title: c.msgs.length ? c.title : q.length > 42 ? `${q.slice(0, 40).trim()}…` : q,
    msgs: [...c.msgs, { id: rid(), role: 'user', text: q }, bot],
  })
}

export function setScope(id: string, scope?: string) {
  const c = chats.find((x) => x.id === id)
  if (c) { chats = chats.map((x) => (x.id === id ? { ...x, scope, ctx: {} } : x)); emit() }
}

export function removeChat(id: string) {
  chats = chats.filter((x) => x.id !== id)
  emit()
}
