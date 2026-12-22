import { useEffect, useRef, useState, type ReactNode } from 'react'
import { RARITY } from '../data/achievements'
import { CONFIDENCE } from '../data/entities'
import type { Confidence, Entity, Rarity } from '../domain/types'

export const Logo = ({ e, size, locked, className = '' }: { e: Entity; size?: number; locked?: boolean; className?: string }) => (
  <img className={`logo ${locked ? 'locked' : ''} ${className}`} src={e.logoAsset} alt={`Logotip: ${e.name}`} width={size} height={size} draggable={false} />
)
export const RarityMark = ({ r }: { r: Rarity }) => (
  <span className={`rarity ${r}`}>
    <svg viewBox="0 0 46 12" width="40" height="11" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${6 + i * 11} 1l5 5-5 5-5-5z`} className={i < RARITY[r].numeral.length || (r === 'legendary') ? 'on' : ''} />)}
    </svg>
    {RARITY[r].label}
  </span>
)
export const ConfidenceMark = ({ c, long }: { c: Confidence; long?: boolean }) => (
  <span className={`conf conf-${c}`} title={CONFIDENCE[c].text}><b>{c}</b>{long && <span>{CONFIDENCE[c].label}</span>}</span>
)
export const Bar = ({ v, label }: { v: number; label: string }) => (
  <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(v * 100)}><i style={{ transform: `scaleX(${v})` }} /></div>
)
export function Dialog({ onClose, className = '', label, children }: { onClose: () => void; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.documentElement.classList.add('modal'); return () => { d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('modal') } }, [])
  return <dialog ref={ref} className={className} aria-label={label} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>{children}</dialog>
}
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
export const ICONS = {
  today: 'M13.5 2.5 6 13.5h5l-1.5 8L18 10h-5.5z',
  awards: 'M12 14.5a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.5 13.5 7 21.5l5-2.8 5 2.8-1.5-8M12 6l2.3 2.5L12 11 9.7 8.5z',
  library: 'M12 6.5C10 4.8 6.500 4.300 3 4.500V19c3.500-.2 7 .3 9 2 2-1.700 5.500-2.200 9-2V4.500c-3.500-.2-7 .3-9 2ZM12 6.500V21M6 9c1.200 0 2.200.2 3 .5M6 12.500c1.200 0 2.200.2 3 .5M18 9c-1.200 0-2.200.2-3 .5M18 12.500c-1.200 0-2.200.2-3 .5',
  goals: 'M4 20 10 8l3.500 6L16 10l4 10ZM10 8V3l4 1.700L10 6.500',
  camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
  add: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', minus: 'M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
}
/** Povečava in celozaslonski ogled logotipa ali ilustracije. */
export function Viewer({ e, start, onClose }: { e: Entity; start: 'logo' | 'illustration'; onClose: () => void }) {
  const [what, setWhat] = useState(start)
  const [zoom, setZoom] = useState(1)
  const box = useRef<HTMLDivElement>(null)
  const set = (z: number) => {
    const b = box.current!, n = Math.min(4, Math.max(1, z)), k = n / zoom
    const x = (b.scrollLeft + b.clientWidth / 2) * k - b.clientWidth / 2, y = (b.scrollTop + b.clientHeight / 2) * k - b.clientHeight / 2
    setZoom(n)
    requestAnimationFrame(() => b.scrollTo(x, y))
  }
  const pick = (w: typeof what) => { setWhat(w); setZoom(1) }
  return (
    <Dialog className="viewer" label={`Povečava: ${e.name}`} onClose={onClose}>
      <div className="viewer-top">
        <div className="seg">
          <button aria-pressed={what === 'logo'} onClick={() => pick('logo')}>Logotip</button>
          <button aria-pressed={what === 'illustration'} onClick={() => pick('illustration')}>Ilustracija</button>
        </div>
        <button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button>
      </div>
      <div className="viewer-box" ref={box} onDoubleClick={() => set(zoom > 1 ? 1 : 2.5)}>
        <div className="viewer-pan" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
          <img src={what === 'logo' ? e.logoAsset : e.illustrationAsset} alt={`${what === 'logo' ? 'Logotip' : 'Ilustracija'}: ${e.name}`} draggable={false} />
        </div>
      </div>
      <div className="viewer-foot">
        <a className="link" href={`#codex-${e.id}`} onClick={onClose}>{e.name}: zgodovinska razlaga</a>
        <div className="zoom">
          <button className="round" aria-label="Pomanjšaj" disabled={zoom <= 1} onClick={() => set(zoom / 1.6)}><Icon d={ICONS.minus} /></button>
          <button className="round" aria-label="Povečaj" disabled={zoom >= 4} onClick={() => set(zoom * 1.6)}><Icon d={ICONS.add} /></button>
        </div>
      </div>
    </Dialog>
  )
}
