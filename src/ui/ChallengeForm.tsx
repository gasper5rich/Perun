import { useMemo, useState } from 'react'
import { addDays, daysBetween, formatDate, today } from '../domain/dates'
import { daysWord, num } from '../domain/labels'
import { active, buildPlan, DEFAULT_CHALLENGE, RAMPS } from '../domain/plan'
import type { Challenge } from '../domain/types'
import { NumField } from './parts'

/** Nastavitev izziva: cilja, začetek, trajanje in lestvica, z živim predogledom. */
export function ChallengeForm({ value, onSave, button }: { value: Challenge | null; onSave: (c: Challenge) => void; button: string }) {
  const [c, setC] = useState<Challenge>(value ?? (today() > addDays(DEFAULT_CHALLENGE.start, 60) ? { ...DEFAULT_CHALLENGE, start: today() } : DEFAULT_CHALLENGE))
  const ok = c.days >= 7 && c.days <= 366 && active(c).length > 0 && /^\d{4}-/.test(c.start)
  const plan = useMemo(() => (ok ? buildPlan(c) : null), [c, ok])
  const e = c.goals.pushups > 0 ? 'pushups' : 'squats', top = plan ? Math.max(...plan.blocks.map((b) => b.daily[e])) : 1
  return (
    <form className="body" onSubmit={(x) => { x.preventDefault(); if (ok) onSave(c) }}>
      <div className="fields"><label>Sklece skupaj<NumField id="cilj-sklece" value={c.goals.pushups} onChange={(v) => setC({ ...c, goals: { ...c.goals, pushups: Math.round(v) } })} /></label>
        <label>Počepi skupaj<NumField id="cilj-pocepi" value={c.goals.squats} onChange={(v) => setC({ ...c, goals: { ...c.goals, squats: Math.round(v) } })} /></label></div>
      <div className="fields"><label>Začetek<input id="zacetek" type="date" value={c.start} onChange={(x) => x.target.value && setC({ ...c, start: x.target.value })} /></label>
        <label>Trajanje (dni)<NumField id="trajanje" value={c.days} max={999} onChange={(v) => setC({ ...c, days: Math.round(v) })} /></label>
        <label>Zadnji dan<input id="konec" type="date" value={c.days > 0 ? addDays(c.start, c.days - 1) : ''} onChange={(x) => x.target.value && setC({ ...c, days: Math.max(0, daysBetween(c.start, x.target.value) + 1) })} /></label></div>
      <div className="chips" role="group" aria-label="Stopnjevanje"><span className="lab">Stopnjevanje</span>{RAMPS.map(([r, l]) => <button type="button" key={r} aria-pressed={c.ramp === r} onClick={() => setC({ ...c, ramp: r })}>{l}</button>)}</div>
      {plan ? <div className="preview">
        <div className="steps" aria-hidden="true">{plan.blocks.map((b) => <i key={b.index} style={{ height: `${(b.daily[e] / top) * 100}%` }} />)}</div>
        <p>Od {num(plan.blocks[0].daily[e])} do {num(plan.blocks[plan.blocks.length - 1].daily[e])} {e === 'pushups' ? 'sklec' : 'počepov'} na dan, povprečno {num(c.goals[e] / c.days)}. {c.days} {daysWord(c.days)}, konec {formatDate(plan.end)}.</p>
      </div> : <p className="problem">Vpiši vsaj en cilj in trajanje od 7 do 366 dni.</p>}
      <button className="btn primary" disabled={!ok}>{button}</button>
    </form>
  )
}
