import { memo, useMemo, useState } from 'react'
import { addDays, daysBetween, formatDate, today, weekday } from '../domain/dates'
import { daysWord, NAMES, num } from '../domain/labels'
import { active, buildPlan, DAYS_MAX, DEFAULT_CHALLENGE, type Plan } from '../domain/plan'
import type { Challenge, Exercise } from '../domain/types'
import { Ladder, RampSlider } from './Ladder'
import { Months } from './Months'
import { NumField, Seg } from './parts'

/** Nastavitev izziva: prvi dan in število dni, cilja, lestvica; koledar se sproti preračuna. */
export function ChallengeForm({ value, onSave, button }: { value: Challenge | null; onSave: (c: Challenge) => void; button: string }) {
  const [c, setC] = useState<Challenge>(value ?? { ...DEFAULT_CHALLENGE, start: today() })
  // kar izbereš nazadnje, obvelja: zadnji dan ostane, ko premakneš prvega, sicer ostane število dni
  const [byEnd, setByEnd] = useState(false)
  const setDays = (v: number) => { setByEnd(false); setC({ ...c, days: Math.round(v) }) }
  const setStart = (start: string) => { const days = byEnd ? daysBetween(start, addDays(c.start, c.days - 1)) + 1 : c.days; if (days < 1) setByEnd(false); setC({ ...c, start, days: days < 1 ? Math.max(1, c.days) : days }) }
  const daysOk = c.days >= 1 && c.days <= DAYS_MAX && /^\d{4}-\d\d-\d\d$/.test(c.start), ok = daysOk && active(c).length > 0
  const plan = useMemo(() => (ok ? buildPlan(c) : null), [c, ok]), [pick, setPick] = useState<Exercise>('pushups')
  const on = active(c), e = on.includes(pick) ? pick : on[0] ?? 'pushups', now = today()
  const starts: [string, string][] = [['Danes', now], ['Jutri', addDays(now, 1)], ['V ponedeljek', addDays(now, 7 - weekday(now))]]
  return (
    <form className="challenge" onSubmit={(x) => { x.preventDefault(); if (ok) onSave(c) }}>
      <section><h2>Kdaj in kako dolgo</h2>
        <div className="goals-in"><label>Prvi dan<input id="zacetek" type="date" value={c.start} onChange={(x) => x.target.value && setStart(x.target.value)} /></label>
          <label>Zadnji dan<input id="konec" type="date" min={c.start} max={addDays(c.start, DAYS_MAX - 1)} value={c.days >= 1 || byEnd ? addDays(c.start, c.days - 1) : ''} onChange={(x) => { if (!x.target.value) return; setByEnd(true); setC({ ...c, days: daysBetween(c.start, x.target.value) + 1 }) }} /></label>
          <label className="wide">Število dni<NumField id="trajanje" value={Math.max(0, c.days)} max={9999} onChange={setDays} /></label></div>
        <div className="chips" role="group" aria-label="Hitra izbira začetka">{starts.map(([l, d]) => <button type="button" key={l} aria-pressed={c.start === d} onClick={() => setStart(d)}>{l}</button>)}</div>
        <div className="chips days" role="group" aria-label="Hitra izbira trajanja">{[30, 60, 100, 200, 365].map((d) => <button type="button" key={d} aria-pressed={c.days === d} onClick={() => setDays(d)}>{d} dni</button>)}</div>
        {daysOk ? <p>{c.days} {daysWord(c.days)}, od <b>{formatDate(c.start, { weekday: true, year: true })}</b> do <b>{formatDate(addDays(c.start, c.days - 1), { weekday: true, year: true })}</b>.</p> : <p className="problem" role="alert">{byEnd && c.days < 1 ? 'Zadnji dan ne more biti pred prvim.' : `Izziv lahko traja od 1 do ${num(DAYS_MAX)} dni.`}</p>}
      </section>
      <section><h2>Cilj</h2><div className="goals-in">
        {(['pushups', 'squats'] as const).map((k) => <label key={k} className={k}>{NAMES[k]}<NumField id={`cilj-${k}`} value={c.goals[k]} max={999999} onChange={(v) => setC({ ...c, goals: { ...c.goals, [k]: Math.round(v) } })} /></label>)}
      </div></section>
      <section><div className="head"><h2>Lestvica</h2>{on.length > 1 && c.goals.pushups !== c.goals.squats && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
        {plan ? <><Ladder plan={plan} exercise={e} /><RampSlider value={c.ramp} plan={plan} exercise={e} onChange={(ramp) => setC({ ...c, ramp })} /></> : <p className="problem">{daysOk ? 'Vpiši vsaj en cilj.' : 'Lestvica se pokaže, ko izbereš število dni.'}</p>}
      </section>
      {plan && <section><div className="head"><h2>Tvoj koledar</h2><p>{c.days} {daysWord(c.days)}</p></div>
        <Preview plan={plan} e={e} /><p className="muted">Svetlejši dan pomeni višji cilj. Povprečno {[...new Set(on.map((k) => num(c.goals[k] / c.days)))].join(' in ')} na dan.</p></section>}
      <section><h2>Kaj šteje</h2><Seg label="Kaj šteje v skupno število" value={c.count} onChange={(count) => setC({ ...c, count })} options={[['all', 'Vse ponovitve'], ['start', 'Od začetka izziva']]} />
        <p className="muted">{c.count === 'all' ? 'V skupno število gre vsaka serija, tudi če jo narediš pred začetkom.' : 'Serije pred začetkom ostanejo zapisane, vendar se ne prištejejo.'}</p></section>
      <button className="btn primary cta" disabled={!ok}>{button}</button>
    </form>
  )
}
const Preview = memo(function Preview({ plan, e }: { plan: Plan; e: Exercise }) {
  const top = Math.max(...plan.daily[e], 1)
  return <Months compact dates={plan.dates} cell={(i, d) => { const k = plan.daily[e][i] / top; return <span className={e} style={{ '--k': `${Math.round(14 + 86 * k)}%`, color: k > 0.5 ? '#1c0e09' : undefined } as React.CSSProperties}>{d}</span> }} />
})
