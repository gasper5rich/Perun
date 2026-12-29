import { useEffect, useState } from 'react'
import { useStore } from '../storage/store'

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches
/** Gibljivi logotip se predvaja enkrat in obstane na zadnji sliki; dodatek v naslovu ga vsakič začne znova. */
export function LogoMotion({ name }: { name: 'zagon' | 'pogled' | 'moc' }) {
  const [src] = useState(() => (still() ? `art/${name}-mir.webp` : `art/${name}.webp?${Date.now()}`))
  return <img className="logo-motion" src={src} width={name === 'moc' ? 840 : 682} height={name === 'moc' ? 720 : 682} alt="Perun" />
}
const KEY = 'perun-zagon'
const due = (now: string) => { try { if (still() || localStorage.getItem(KEY) === now) return false; localStorage.setItem(KEY, now); return true } catch { return false } }
/** Uvod enkrat na dan, ko imaš izziv. Traja sekundo in pol, dotik ga preskoči; počasna povezava ga ne zadržuje. */
export function Splash() {
  const { now, run } = useStore(), [on, setOn] = useState(() => !!run && due(now)), [ready, setReady] = useState(false), [out, setOut] = useState(false), [src] = useState(() => `art/zagon.webp?${Date.now()}`)
  useEffect(() => { if (!on) return; const id = setTimeout(() => setOut(true), ready ? 1750 : 900); return () => clearTimeout(id) }, [on, ready])
  useEffect(() => { if (!out) return; const id = setTimeout(() => setOn(false), 320); return () => clearTimeout(id) }, [out])
  return on ? <div className={`splash ${out ? 'out' : ''}`} onPointerDown={() => setOut(true)} aria-hidden="true"><img className="logo-motion" src={src} width={682} height={682} alt="" onLoad={() => setReady(true)} /></div> : null
}
