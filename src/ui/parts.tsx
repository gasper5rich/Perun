import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'

/** Črta napredka; `mark` je lega, kjer bi po načrtu moral biti. */
export const Bar = ({ v, label, kind = '', mark }: { v: number; label: string; kind?: string; mark?: number }) => (
  <div className={`bar ${kind}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.floor(v * 100))}><i style={{ width: `${Math.min(1, v) * 100}%` }} />{mark !== undefined && mark > 0 && mark < 1 && <b style={{ left: `${mark * 100}%` }} />}</div>
)
export const Seg = <T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) => (
  <div className="seg" role="group" aria-label={label}>{options.map(([k, l]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}</div>
)
/** Celoštevilsko ali decimalno polje, ki med tipkanjem dovoli prazno vrednost in vejico. */
export function NumField({ id, value, onChange, max = 1e6, decimal, label, hint = '0' }: { id: string; value: number; onChange: (v: number) => void; max?: number; decimal?: boolean; label?: string; hint?: string }) {
  const [t, setT] = useState<string | null>(null)
  const shown = t ?? (value ? String(value).replace('.', ',') : '')
  return <input id={id} aria-label={label} inputMode={decimal ? 'decimal' : 'numeric'} value={shown} placeholder={hint} onFocus={(e) => e.target.select()} onBlur={() => setT(null)}
    onChange={(e) => { const s = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, ''); setT(s); onChange(Math.min(max, parseFloat(s.replace(',', '.')) || 0)) }} />
}
/** Povlek ročaja navzdol zapre spodnje okno, kot v domačih aplikacijah. */
function Grab({ sheet, onClose }: { sheet: RefObject<HTMLDialogElement | null>; onClose: () => void }) {
  const from = useRef<{ y: number; t: number } | null>(null)
  const end = (e: PointerEvent<HTMLDivElement>) => { const a = from.current, d = sheet.current; from.current = null; if (!a || !d) return; const dy = e.clientY - a.y; d.style.transition = 'transform .22s cubic-bezier(.2,.75,.2,1)'; if (e.type === 'pointerup' && (dy > 110 || (dy > 30 && dy / Math.max(1, performance.now() - a.t) > 0.6))) { d.style.transform = 'translateY(100%)'; setTimeout(onClose, 180) } else d.style.transform = '' }
  return <div className="grab" aria-hidden="true" onPointerDown={(e) => { from.current = { y: e.clientY, t: performance.now() }; e.currentTarget.setPointerCapture(e.pointerId); if (sheet.current) sheet.current.style.transition = 'none' }}
    onPointerMove={(e) => { if (from.current && sheet.current) sheet.current.style.transform = `translateY(${Math.max(0, e.clientY - from.current.y)}px)` }} onPointerUp={end} onPointerCancel={end}><i /></div>
}
export function Dialog({ onClose, className = '', label, children }: { onClose: () => void; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.documentElement.classList.add('modal'); return () => { d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('modal') } }, [])
  return <dialog ref={ref} className={className} aria-label={label} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>{className.includes('sheet') && <Grab sheet={ref} onClose={onClose} />}{children}</dialog>
}
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
export const ICONS = {
  today: 'M13.5 2.5 6 13.5h5l-1.5 8L18 10h-5.5z',
  calendar: 'M4 6h16v14H4ZM4 10.500h16M8.500 3v5M15.500 3v5',
  kettlebell: 'M8.200 10C7 6 8.200 3.500 12 3.500S17 6 15.800 10M12 8.500c-4 0-6.500 2.700-6.500 6.200 0 2.400 1.200 4.300 2.800 5.800h7.400c1.600-1.500 2.800-3.400 2.800-5.800 0-3.500-2.500-6.200-6.500-6.200Z',
  charts: 'M4 4v16h16M7.500 15.500l4-5 3 2.500 5-7',
  statue: 'M12 3a2.800 2.800 0 0 1 2.800 2.800c0 1.200-.7 2.200-1.600 2.700 2.300.4 3.800 1.700 3.800 3.500v3h-2v3H9v-3H7v-3c0-1.800 1.500-3.100 3.800-3.500-.9-.5-1.600-1.500-1.600-2.700A2.800 2.800 0 0 1 12 3ZM6 21h12',
  phone: 'M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3ZM11 18h2',
  split: 'M4 6h5v5H4ZM4 14h5v5H4ZM13 7h7M13 10h4M13 15h7M13 18h4', list: 'M4 7h2M4 12h2M4 17h2M9 7h11M9 12h11M9 17h11',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400ZM9 14.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400Z',
  camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
  add: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', minus: 'M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M5 12.500 10 17.500 19.500 7',
}
