import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

// Three kinds of page and no more, so a router library would be most of the code.
// The single-file build opens from disk, where the real path is the file's, so it routes on #/path.

const HASH = import.meta.env.MODE === 'single'

export function here() {
  if (!HASH) return { path: location.pathname, search: location.search }
  const h = location.hash.slice(1) || '/', q = h.indexOf('?')
  return q < 0 ? { path: h, search: '' } : { path: h.slice(0, q), search: h.slice(q) }
}

const href = (to: string) => (HASH ? `#${to}` : to)

export function usePath() {
  const [path, setPath] = useState(here)
  useEffect(() => {
    const f = () => setPath(here())
    addEventListener('popstate', f)
    addEventListener('hashchange', f)
    return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f) }
  }, [])
  return path
}

export function go(to: string) {
  const now = here()
  if (to !== now.path + now.search) history.pushState(null, '', href(to))
  scrollTo({ top: 0, behavior: 'instant' })
  dispatchEvent(new PopStateEvent('popstate'))
}

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={href(to)} {...rest} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
      e.preventDefault()
      go(to)
    }} />
  )
}
