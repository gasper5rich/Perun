import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Okvir grafa: izmeri širino, nariše mrežo in poskrbi za dotik ali miško. */
export function Frame({ height, max, ticks, xs, tip, label, children }: { height: number; max: number; ticks: number[]; xs: { at: number; text: string }[]; tip: (f: number) => { at: number; title: string; rows: ReactNode } | null; label: string; children: (p: { x: (f: number) => number; y: (v: number) => number; w: number; base: number }) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0), [f, setF] = useState<number | null>(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect() }, [])
  const L = 40, R = 14, T = 12, B = 24, base = height - B, x = (v: number) => L + v * (w - L - R), y = (v: number) => base - (v / (max || 1)) * (base - T), t = f === null ? null : tip(f)
  const move = (e: React.PointerEvent) => { const b = ref.current!.getBoundingClientRect(); setF(Math.max(0, Math.min(1, (e.clientX - b.left - L) / (w - L - R)))) }
  return (
    <div className="chart" ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setF(null)}>
      {w > 0 && <svg width={w} height={height} role="img" aria-label={label}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 7} y={y(v) + 4} textAnchor="end">{v >= 10000 ? `${v / 1000}k` : v.toLocaleString('sl-SI', { useGrouping: 'always' })}</text></g>)}
        {xs.map((q, i) => <text key={q.text} x={x(q.at)} y={height - 5} textAnchor={i === 0 ? 'start' : i === xs.length - 1 ? 'end' : 'middle'}>{q.text}</text>)}
        {t && <line x1={x(t.at)} x2={x(t.at)} y1={T} y2={base} className="cross" />}
        {children({ x, y, w, base })}
      </svg>}
      {t && <div className="tip" style={x(t.at) > w / 2 ? { right: w - x(t.at) + 10 } : { left: x(t.at) + 10 }}><b>{t.title}</b>{t.rows}</div>}
    </div>
  )
}
export const niceTicks = (max: number, n = 4) => { const raw = max / n, p = 10 ** Math.floor(Math.log10(raw || 1)), s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw) ?? p; return Array.from({ length: Math.ceil(max / s) + 1 }, (_, i) => i * s) }
