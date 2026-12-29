import { useState } from 'react'
import { daysBetween, short } from '../domain/dates'
import { exWord, num } from '../domain/labels'
import { blockSize, RAMP_MIN, type Block, type Plan, type Totals } from '../domain/plan'
import type { Exercise } from '../domain/types'

/** Progresivna lestvica: vsaka stopnica je en blok, višina je dnevni cilj. */
export function Ladder({ plan, exercise: e, totals, now }: { plan: Plan; exercise: Exercise; totals?: Totals; now?: string }) {
  const at = now ? daysBetween(plan.dates[0], now) : -1, cur = at >= 0 && at < plan.dates.length ? Math.floor(at / blockSize(plan.dates.length)) : 0
  const [pick, setPick] = useState<number | null>(null), i = Math.min(pick ?? cur, plan.blocks.length - 1), b = plan.blocks[i], top = Math.max(...plan.blocks.map((x) => x.daily[e]), 1)
  const n = plan.blocks.length, span = (x: Block) => (x.start === x.end ? short(x.start) : `${short(x.start)}–${short(x.end)}`)
  const done = (k: number) => { const x = plan.blocks[k]; return totals ? Math.min(1, plan.dates.slice(x.from, x.to + 1).reduce((s, d) => s + (totals.get(d)?.[e] ?? 0), 0) / (x.total[e] || 1)) : 0 }
  return (
    <div className={`ladder ${e}`}>
      <div className="stairs" role="group" aria-label="Lestvica po blokih">{plan.blocks.map((x) => <button type="button" key={x.index} aria-pressed={x.index === i} className={at >= 0 && x.index === cur ? 'cur' : ''} onClick={() => setPick(x.index)} aria-label={`${span(x)}: ${x.daily[e]} na dan`}>
        {(n * num(top).length <= 42 || x.index === i || ((x.index === 0 || x.index === n - 1) && Math.abs(x.index - i) >= n / 7)) && <span>{num(x.daily[e])}</span>}<i style={{ height: `${16 + (x.daily[e] / top) * 128}px` }}><b style={{ height: `${done(x.index) * 100}%` }} /></i></button>)}</div>
      <p className="stair-info"><b>{num(b.daily[e])} {exWord(e, b.daily[e])} na dan</b><span>{span(b)}{b.start !== b.end && `, skupaj ${num(b.total[e])}`}</span></p>
    </div>
  )
}
/** Drsnik za strmino. Levo je enakomerno, desno strmo. */
export function RampSlider({ value, plan, exercise: e, onChange }: { value: number; plan: Plan; exercise: Exercise; onChange: (r: number) => void }) {
  const first = plan.blocks[0].daily[e], last = plan.blocks[plan.blocks.length - 1].daily[e], pos = 100 - Math.round(((value - RAMP_MIN) / (1 - RAMP_MIN)) * 100)
  if (plan.blocks.length < 2) return null
  return (
    <div className="ramp">
      <div className="ramp-ends"><p><span>Prvi dan</span><b>{num(first)}</b></p><p><span>{plan.dates.length <= 14 ? 'Zadnji dan' : 'Zadnji blok'}</span><b>{num(last)}</b></p></div>
      <input id="strmina" type="range" min={0} max={100} step={1} value={pos} style={{ '--v': `${pos}%` } as React.CSSProperties} aria-label="Strmina lestvice" aria-valuetext={`od ${first} do ${last} na dan`} onChange={(x) => onChange(Math.round((RAMP_MIN + ((100 - +x.target.value) / 100) * (1 - RAMP_MIN)) * 1000) / 1000)} />
      <p className="ramp-cap"><span>Enakomerno</span><span>Strmo</span></p>
    </div>
  )
}
