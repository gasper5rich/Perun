import { useEffect, useRef, useState, type ReactNode } from 'react'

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
export function Dialog({ onClose, className = '', label, children }: { onClose: () => void; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.documentElement.classList.add('modal'); return () => { d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('modal') } }, [])
  return <dialog ref={ref} className={className} aria-label={label} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>{children}</dialog>
}
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
export const ICONS = {
  today: 'M13.5 2.5 6 13.5h5l-1.5 8L18 10h-5.5z',
  calendar: 'M4 6h16v14H4ZM4 10.500h16M8.500 3v5M15.500 3v5',
  kettlebell: 'M8.200 10C7 6 8.200 3.500 12 3.500S17 6 15.800 10M12 8.500c-4 0-6.500 2.700-6.500 6.200 0 2.400 1.200 4.300 2.800 5.800h7.400c1.600-1.500 2.800-3.400 2.800-5.800 0-3.500-2.500-6.200-6.500-6.200Z',
  charts: 'M4 4v16h16M7.500 15.500l4-5 3 2.500 5-7',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400ZM9 14.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400Z',
  camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
  add: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', minus: 'M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', check: 'M5 12.500 10 17.500 19.500 7',
}
