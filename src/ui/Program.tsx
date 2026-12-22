import { useState } from 'react'
import { PROGRAM, workoutsNeeded } from '../data/achievements'
import { addDays, formatDate, today } from '../domain/dates'
import { daysWord } from '../domain/labels'
import { useStore } from '../storage/store'
import { Icon, ICONS } from './parts'

/** Program poljubne dolžine, narisan kot rovaš: ena zareza je en zabeležen dan. */
export function Program({ manage }: { manage?: boolean }) {
  const { data, stats, saveSettings } = useStore()
  const p = stats.program, s = data.settings, n = Math.min(p.days, p.length)
  const [pick, setPick] = useState<number | null>(null)
  const start = async (days: number) => {
    const old = s.program
    // stari program gre v zgodovino, da njegovi dnevi še naprej štejejo
    const past = old && old.startDate < today() ? [...s.pastPrograms, { ...old, endDate: addDays(today(), -1) }] : s.pastPrograms
    if (await saveSettings({ ...s, pastPrograms: past, program: { startDate: today(), days } })) setPick(null)
  }
  const extend = async (days: number) => { if (await saveSettings({ ...s, program: { ...s.program!, days } })) setPick(null) }
  const choosing = !p.active || pick !== null
  const len = pick ?? 30, ok = len >= PROGRAM.min && len <= PROGRAM.max
  return (
    <section className="band program">
      <div className="head"><h2>Moj program</h2>{p.active && <p>{n} od {p.length} dni</p>}</div>
      {p.active && <Tally n={n} total={p.length} />}
      {p.active && !choosing && (p.done
        ? <p>Program je zaključen. Kako dolg bo naslednji?</p>
        : <p className="muted">Začetek {formatDate(s.program!.startDate)}. Šteje vsak dan s treningom, počitkom ali boleznijo, izpuščen dan pa program samo podaljša. Treningi: {p.workouts} od najmanj {p.needed}.</p>)}
      {!p.active && <p className="muted">Koliko časa si boš dal, izbereš sam. Počitek in bolezen štejeta kot zabeležen dan.</p>}
      {p.active && !choosing && (manage || p.done) && <button className={p.done ? 'btn small primary' : 'link'} onClick={() => setPick(p.length)}>{p.done ? 'Izberi nov program' : 'Spremeni trajanje ali začni znova'}</button>}
      {choosing && <form className="pick" onSubmit={(e) => { e.preventDefault(); if (ok) void (p.active && !p.done ? extend(len) : start(len)) }}>
        <fieldset className="chips"><legend>Trajanje</legend>{PROGRAM.options.map((d) => <button type="button" key={d} aria-pressed={len === d} onClick={() => setPick(d)}>{d} dni</button>)}</fieldset>
        <label className="own">Ali vpiši svoje število dni<input id="program-dni" inputMode="numeric" value={len || ''} onChange={(e) => setPick(Math.min(9999, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0))} /></label>
        <p className="muted">{ok ? `Za zaključek potrebuješ ${len} ${daysWord(len)} z zapisom, od tega vsaj ${workoutsNeeded(len)} s treningom.${len < PROGRAM.awardFrom ? ` Straža Arkone se odklene pri programih od ${PROGRAM.awardFrom} dni naprej.` : ''}` : `Izberi od ${PROGRAM.min} do ${PROGRAM.max} dni.`}</p>
        <div className="row"><button className="btn small primary" disabled={!ok}><Icon d={ICONS.today} />{p.active && !p.done ? 'Shrani trajanje' : 'Začni program'}</button>
          {p.active && !p.done && <button type="button" className="btn small" disabled={!ok} onClick={() => void start(len)}>Začni znova danes</button>}
          {p.active && <button type="button" className="link" onClick={() => setPick(null)}>Prekliči</button>}</div>
      </form>}
    </section>
  )
}
function Tally({ n, total }: { n: number; total: number }) {
  // pri dolgih programih ena palica pomeni največ 90 dni
  const rows = Math.ceil(total / 90)
  return <div className="tallies" role="img" aria-label={`Rovaš: ${n} od ${total} zarez`}>{Array.from({ length: rows }, (_, r) => {
    const from = r * 90, count = Math.min(90, total - from), step = 340.2 / Math.max(count, rows > 1 ? 90 : count)
    return <svg key={r} className="tally" viewBox="0 0 364 58" aria-hidden="true">
      <path d="M4 12Q90 5 182 9T360 12Q364 30 359 46Q270 53 182 49T5 46Q0 30 4 12Z" className="stick" />
      {Array.from({ length: count }, (_, i) => { const big = (from + i + 1) % 10 === 0; return <path key={i} d={`M${12 + step * (i + 0.5)} ${big ? 12 : 18}V${big ? 46 : 40}`} className={from + i < n ? 'cut' : 'todo'} /> })}
    </svg> })}</div>
}
