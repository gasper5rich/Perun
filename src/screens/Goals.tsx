import { useState } from 'react'
import { formatDate, today } from '../domain/dates'
import { DISTANCES, EXERCISES, GOALS, METRICS, num } from '../domain/labels'
import type { DistanceKind, Exercise, Goal, GoalCategory, Measurement } from '../domain/types'
import { useStore } from '../storage/store'
import { exportData } from '../storage/transfer'
import { Icon, ICONS } from '../ui/parts'
import { Decimal, newId } from '../ui/WorkoutDialog'
import { Program } from '../ui/Program'

const text = (g: Goal) => g.category === 'strength' ? `${EXERCISES[g.exercise!]}: ${num(g.target)} v eni seriji` : g.category === 'endurance' ? `${DISTANCES[g.distance!]}: ${num(g.target, 1)} km naenkrat` : `${METRICS[g.metric!].label}: ${g.direction === 'up' ? 'vsaj' : 'največ'} ${num(g.target, 1)} ${METRICS[g.metric!].unit}`

function GoalCard({ c }: { c: GoalCategory }) {
  const { data, stats, saveGoal, removeGoal } = useStore()
  const g = data.goals.find((x) => x.category === c)
  const done = g && data.milestones.find((m) => m.id === `goal:${g.id}`)
  const [edit, setEdit] = useState(false)
  const [d, setD] = useState<Goal>(() => g ?? { id: '', category: c, createdAt: '', target: 0, exercise: 'pushups', distance: 'run', metric: 'waist', direction: 'down' })
  const save = async () => { if (d.target > 0 && (await saveGoal({ ...d, id: newId(), createdAt: today() }, g?.id))) setEdit(false) }
  return (
    <article className="goal"><h3>{GOALS[c]}{stats.goalCategories.includes(c) && <span className="ok">Doseženo</span>}</h3>
      {!edit ? <>
        <p>{g ? text(g) : 'Cilj še ni določen.'}</p>
        <div className="row"><button className="link" onClick={() => setEdit(true)}>{!g ? 'Določi cilj' : done ? 'Nov cilj' : 'Spremeni'}</button>{g && <button className="link" onClick={() => void removeGoal(g.id)}>Odstrani</button>}</div>
      </> : <form className="fields" onSubmit={(e) => { e.preventDefault(); void save() }}>
        {c === 'strength' && <label>Vaja<select id="c-vaja" value={d.exercise} onChange={(e) => setD({ ...d, exercise: e.target.value as Exercise })}>{(Object.keys(EXERCISES) as Exercise[]).map((x) => <option key={x} value={x}>{EXERCISES[x]}</option>)}</select></label>}
        {c === 'endurance' && <label>Aktivnost<select id="c-akt" value={d.distance} onChange={(e) => setD({ ...d, distance: e.target.value as DistanceKind })}>{(Object.keys(DISTANCES) as DistanceKind[]).map((x) => <option key={x} value={x}>{DISTANCES[x]}</option>)}</select></label>}
        {c === 'transformation' && <><label>Meritev<select id="c-mera" value={d.metric} onChange={(e) => setD({ ...d, metric: e.target.value as Measurement['metric'] })}>{(Object.keys(METRICS) as Measurement['metric'][]).map((x) => <option key={x} value={x}>{METRICS[x].label}</option>)}</select></label>
          <label>Smer<select id="c-smer" value={d.direction} onChange={(e) => setD({ ...d, direction: e.target.value as 'up' | 'down' })}><option value="down">Največ</option><option value="up">Vsaj</option></select></label></>}
        <label>{c === 'strength' ? 'Ponovitev v seriji' : c === 'endurance' ? 'Kilometrov' : METRICS[d.metric!].unit}<Decimal id={`c-cilj-${c}`} value={d.target} max={2000} onChange={(target) => setD({ ...d, target })} /></label>
        <div className="row"><button className="btn small primary">Shrani cilj</button><button type="button" className="link" onClick={() => setEdit(false)}>Prekliči</button></div>
      </form>}
    </article>
  )
}
export function Goals() {
  const store = useStore(), { data, stats } = store
  const [m, setM] = useState<{ metric: Measurement['metric']; value: number; k: number }>({ metric: 'waist', value: 0, k: 0 })
  const [backup, setBackup] = useState<'' | 'out' | 'in'>(''), [paste, setPaste] = useState(''), [msg, setMsg] = useState('')
  const week = data.settings.weeklyTarget
  const copy = async () => { try { await navigator.clipboard.writeText(exportData(data)); setMsg('Kopija je v odložišču. Prilepi jo v Beležke ali e-pošto.') } catch { setBackup('out'); setMsg('Označi spodnje besedilo in ga kopiraj.') } }
  return (
    <>
      <section className="band title"><h1>Cilji in napredek</h1></section>
      <section className="band totals">
        <div><b>{num(stats.totalReps)}</b><span>ponovitev</span></div><div><b>{num(stats.distanceKm, 1)}</b><span>kilometrov</span></div><div><b>{num(stats.trackedDays)}</b><span>zabeleženih dni</span></div><div><b>{num(stats.personalRecords)}</b><span>izboljšanih rekordov</span></div>
      </section>
      <section className="band"><div className="head"><h2>Tedenski cilj</h2><div className="stepper"><button className="round" aria-label="Manj treningov" disabled={week <= 1} onClick={() => void store.saveSettings({ ...data.settings, weeklyTarget: week - 1 })}><Icon d={ICONS.minus} /></button><b>{week}</b><button className="round" aria-label="Več treningov" disabled={week >= 14} onClick={() => void store.saveSettings({ ...data.settings, weeklyTarget: week + 1 })}><Icon d={ICONS.add} /></button></div></div>
        <p className="muted">Sprememba cilja ne vpliva na dosežke, ki jih že imaš.</p></section>
      <section className="band"><h2>Trije osebni cilji</h2><p className="muted">Ko dosežeš po enega v vsaki skupini, se odklene Triglavova trojnost.</p>
        <div className="goals">{(['strength', 'endurance', 'transformation'] as const).map((c) => <GoalCard key={c} c={c} />)}</div></section>
      <Program manage />
      <section className="band"><h2>Meritve</h2>
        <form className="fields" onSubmit={async (e) => { e.preventDefault(); if (m.value > 0 && (await store.addMeasurement({ id: newId(), date: today(), metric: m.metric, value: m.value }))) setM({ ...m, value: 0, k: m.k + 1 }) }}>
          <label>Meritev<select id="m-vrsta" value={m.metric} onChange={(e) => setM({ ...m, metric: e.target.value as Measurement['metric'] })}>{(Object.keys(METRICS) as Measurement['metric'][]).map((x) => <option key={x} value={x}>{METRICS[x].label}</option>)}</select></label>
          <label>Vrednost ({METRICS[m.metric].unit})<Decimal key={m.k} id="m-vrednost" value={m.value} max={400} onChange={(value) => setM({ ...m, value })} /></label>
          <button className="btn small" disabled={!m.value}>Dodaj</button>
        </form>
        <ul className="log">{[...data.measurements].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((x) => <li key={x.id}><div><b>{METRICS[x.metric].label}</b> <span className="muted">{formatDate(x.date, { day: 'numeric', month: 'long' })}</span></div><strong>{num(x.value, 1)} {METRICS[x.metric].unit}</strong><div className="log-act"><button className="link" onClick={() => void store.removeMeasurement(x.id)}>Izbriši</button></div></li>)}</ul></section>
      {Object.keys(stats.records).length > 0 && <section className="band"><h2>Osebni rekordi</h2><dl className="records">{Object.entries(stats.records).map(([k, n]) => <div key={k}><dt>{EXERCISES[k as Exercise] ?? DISTANCES[k as DistanceKind]}</dt><dd>{num(n, 2)}{k in DISTANCES ? ' km' : ' v seriji'}</dd></div>)}</dl></section>}
      <section className="band"><h2>Varnostna kopija</h2><p className="muted">Podatki so shranjeni samo v tej napravi in tem brskalniku. Občasno si shrani kopijo.</p>
        <div className="row"><button className="btn small" onClick={() => void copy()}>Kopiraj podatke</button><button className="btn small" onClick={() => { setBackup(backup === 'in' ? '' : 'in'); setMsg('') }}>Obnovi iz kopije</button></div>
        {backup === 'out' && <textarea id="k-ven" aria-label="Varnostna kopija" readOnly value={exportData(data)} onFocus={(e) => e.target.select()} />}
        {backup === 'in' && <><textarea id="k-noter" aria-label="Prilepi varnostno kopijo" placeholder="Prilepi besedilo kopije" value={paste} onChange={(e) => setPaste(e.target.value)} /><button className="btn small primary" disabled={!paste.trim()} onClick={async () => { if (await store.restore(paste)) { setPaste(''); setBackup(''); setMsg('Podatki so obnovljeni.') } }}>Obnovi</button></>}
        {msg && <p role="status">{msg}</p>}</section>
    </>
  )
}
