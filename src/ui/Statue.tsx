import { useEffect, useRef, useState, type CSSProperties } from 'react'

const TOP = 0.105, FOOT = 0.985 // vrh glave in spodnji rob podstavka v sliki
/** Kip se od podstavka navzgor prekriva z barvo: levo turkizna za sklece, desno peščena za počepe. */
export function Statue({ left, right, storm = 1, word = true, from, only, spark }: { left: number; right: number; storm?: number; word?: boolean; from?: { left: number; right: number }; /** kadar je v izzivu ena sama vaja, prekrije cel kip */ only?: 'gold' | 'steel'; /** ob spremembi rob kovine zažari */ spark?: number }) {
  const [on, setOn] = useState(false), root = useRef<HTMLDivElement>(null)
  useEffect(() => { const id = setTimeout(() => setOn(true), 120); return () => clearTimeout(id) }, [])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    let raf = 0
    const move = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => root.current?.style.setProperty('--p', String(Math.min(600, scrollY)))) }
    addEventListener('scroll', move, { passive: true })
    return () => { removeEventListener('scroll', move); cancelAnimationFrame(raf) }
  }, [])
  const cut = (r: number) => `${(FOOT - Math.min(1, Math.max(0, r)) * (FOOT - TOP)) * 100}%`
  const l = cut(on ? left : from?.left ?? 0), r = cut(on ? right : from?.right ?? 0)
  return (
    <div className="statue" ref={root} aria-hidden="true">
      <img className="storm" src="art/nevihta.webp" alt="" style={{ opacity: 0.34 + 0.66 * Math.min(1, storm) }} />
      {word && <img className="word" src="art/napis.webp" width={889} height={227} alt="" />}
      <div className={`idol ${only ?? ''}`} style={{ '--l': l, '--r': r } as CSSProperties}>
        <img src="art/kip.webp" alt="" /><img className="gold" src="art/kip-zlato.webp" alt="" /><img className="steel" src="art/kip-jeklo.webp" alt="" />
        <div className={`edge ${spark ? 'flare' : ''}`} key={spark ?? 0}><i className="gl" /><i className="sl" /></div>
      </div>
    </div>
  )
}
/** Število, ki steče od prejšnje do nove vrednosti. */
export function useCount(value: number) {
  const [n, setN] = useState(0), last = useRef(0)
  useEffect(() => {
    const a = last.current, t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : Math.abs(value - a) > 200 ? 1100 : 450
    let raf = 0
    const step = (t: number) => { const k = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1, v = Math.round(a + (value - a) * (1 - (1 - k) ** 3)); last.current = v; setN(v); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return n
}
