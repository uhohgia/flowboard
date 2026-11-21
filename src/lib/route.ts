import { useSyncExternalStore } from 'react'

export type Route = { name: 'dashboard' } | { name: 'board'; id: string }

export const dashboardHref = '#/'
export const boardHref = (id: string) => `#/board/${id}`

export function parseHash(hash: string): Route {
  const match = /^#\/board\/([^/]+)\/?$/.exec(hash)
  return match ? { name: 'board', id: match[1] } : { name: 'dashboard' }
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** Current route, derived from the URL hash (`#/` or `#/board/<id>`). */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return parseHash(hash)
}
