import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

// Three kinds of page and no more, so a router library would be most of the code.

export function usePath() {
  const [path, setPath] = useState({ path: location.pathname, search: location.search })
  useEffect(() => {
    const f = () => setPath({ path: location.pathname, search: location.search })
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  return path
}

export function go(to: string) {
  if (to !== location.pathname + location.search) history.pushState(null, '', to)
  scrollTo({ top: 0, behavior: 'instant' })
  dispatchEvent(new PopStateEvent('popstate'))
}

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={to} {...rest} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
      e.preventDefault()
      go(to)
    }} />
  )
}
