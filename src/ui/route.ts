import { useLayoutEffect, useSyncExternalStore } from 'react'
/** Navigacija na preprostih sidrih (#knjiznica, #codex-perun), ki deluje brez strežnika. */
const read = () => decodeURIComponent(location.hash.slice(1)) || 'danes'
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const useRoute = () => useSyncExternalStore(sub, read)
export const go = (r: string) => { fresh = true; location.hash = r }

const pos = new Map<string, number>()
let fresh = true, current = ''
addEventListener('click', (e) => { if ((e.target as Element).closest?.('a[href^="#"]')) fresh = true }, true)
addEventListener('scroll', () => { if (current === read()) pos.set(current, scrollY) }, { passive: true })
export const useScrollMemory = (route: string) => useLayoutEffect(() => {
  current = route
  scrollTo(0, fresh ? 0 : (pos.get(route) ?? 0))
  fresh = false
}, [route])
