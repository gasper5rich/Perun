import { useMemo, useState } from 'react'
import { addDays, daysBetween, formatDate, today, weekday } from '../domain/dates'
import { daysWord, NAMES, num } from '../domain/labels'
import { active, buildPlan, DEFAULT_CHALLENGE } from '../domain/plan'
import type { Challenge, Exercise } from '../domain/types'
import { Ladder, RampSlider } from './Ladder'
import { NumField, Seg } from './parts'

/** Nastavitev izziva: cilja, lestvica z drsnikom, prost začetek in trajanje. */
export function ChallengeForm({ value, onSave, button }: { value: Challenge | null; onSave: (c: Challenge) => void; button: string }) {
  const [c, setC] = useState<Challenge>(value ?? { ...DEFAULT_CHALLENGE, start: today() })
  const ok = c.days >= 7 && c.days <= 366 && active(c).length > 0 && /^\d{4}-\d\d-\d\d$/.test(c.start)
  const plan = useMemo(() => (ok ? buildPlan(c) : null), [c, ok]), [pick, setPick] = useState<Exercise>('pushups')
  const on = active(c), e = on.includes(pick) ? pick : on[0] ?? 'pushups', now = today()
  const starts: [string, string][] = [['Danes', now], ['Jutri', addDays(now, 1)], ['V ponedeljek', addDays(now, 7 - weekday(now))]]
  return (
    <form className="challenge" onSubmit={(x) => { x.preventDefault(); if (ok) onSave(c) }}>
      <section><h2>Cilj</h2><div className="goals-in">
        {(['pushups', 'squats'] as const).map((k) => <label key={k} className={k}>{NAMES[k]}<NumField id={`cilj-${k}`} value={c.goals[k]} max={999999} onChange={(v) => setC({ ...c, goals: { ...c.goals, [k]: Math.round(v) } })} /></label>)}
      </div></section>
      <section><div className="head"><h2>Lestvica</h2>{on.length > 1 && c.goals.pushups !== c.goals.squats && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
        {plan ? <><Ladder plan={plan} exercise={e} /><RampSlider value={c.ramp} plan={plan} exercise={e} onChange={(ramp) => setC({ ...c, ramp })} /></> : <p className="problem">Vpiši vsaj en cilj in trajanje od 7 do 366 dni.</p>}
      </section>
      <section><h2>Začetek</h2>
        <div className="chips" role="group" aria-label="Hitra izbira začetka">{starts.map(([l, d]) => <button type="button" key={l} aria-pressed={c.start === d} onClick={() => setC({ ...c, start: d })}>{l}</button>)}</div>
        <div className="fields"><label>Datum začetka<input id="zacetek" type="date" value={c.start} onChange={(x) => x.target.value && setC({ ...c, start: x.target.value })} /></label>
          <label>Trajanje (dni)<NumField id="trajanje" value={c.days} max={999} onChange={(v) => setC({ ...c, days: Math.round(v) })} /></label>
          <label>Zadnji dan<input id="konec" type="date" min={addDays(c.start, 6)} value={c.days > 0 ? addDays(c.start, c.days - 1) : ''} onChange={(x) => x.target.value && setC({ ...c, days: Math.max(0, daysBetween(c.start, x.target.value) + 1) })} /></label></div>
        {plan && <p className="muted">{c.days} {daysWord(c.days)}, do {formatDate(plan.end)}. Povprečno {[...new Set(on.map((k) => num(c.goals[k] / c.days)))].join(' in ')} na dan.</p>}
      </section>
      <section><h2>Kaj šteje</h2><Seg label="Kaj šteje v skupno število" value={c.count} onChange={(count) => setC({ ...c, count })} options={[['all', 'Vse ponovitve'], ['start', 'Od začetka izziva']]} />
        <p className="muted">{c.count === 'all' ? 'V skupno število gre vsaka serija, tudi če jo narediš pred začetkom.' : 'Serije pred začetkom ostanejo zapisane, vendar se ne prištejejo.'}</p></section>
      <button className="btn primary cta" disabled={!ok}>{button}</button>
    </form>
  )
}
