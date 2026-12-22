import { useState } from 'react'
import type { Countable } from '../counting/methods'
import { today } from '../domain/dates'
import { EXERCISES, TYPES, num, repsWord } from '../domain/labels'
import { hasContent, repsOf } from '../domain/stats'
import type { Exercise, Workout, WorkoutType } from '../domain/types'
import { useStore } from '../storage/store'
import { CounterDialog } from './CounterDialog'
import { Dialog, Icon, ICONS } from './parts'

const KEY = 'perun-osnutek'
export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
const blank = (): Workout => ({ id: newId(), date: today(), createdAt: '', updatedAt: '', type: 'strength', entries: [{ exercise: 'pushups', sets: [10] }], distanceKm: 0, minutes: 0, note: '', source: 'manual' })
const stored = (): Workout | null => { try { const d = JSON.parse(localStorage.getItem(KEY) ?? ''); if (d?.id && Array.isArray(d.entries)) return { ...blank(), ...d, date: d.date > today() ? today() : d.date } } catch { /* brez osnutka */ } return null }
const keep = (w: Workout) => { try { localStorage.setItem(KEY, JSON.stringify(w)) } catch { /* ni shrambe */ } }
/** Osnutek obstaja samo, če ga je uporabnik res začel; predlagana serija ni osnutek. */
const start = (c?: { exercise: Exercise; sets: number[] }): Workout => {
  const d = stored()
  if (!c) return d ?? blank()
  const w = addSets(d ?? { ...blank(), entries: [] }, c.exercise, c.sets)
  keep(w)
  return w
}
const forget = () => { try { localStorage.removeItem(KEY) } catch { /* ni shrambe */ } }

const isCountable = (e: Exercise): e is Countable => e === 'pushups' || e === 'squats'
/** Preštete serije doda k isti vaji; prazna ali predlagana serija se umakne. */
export const addSets = (w: Workout, exercise: Exercise, sets: number[], replace = false): Workout => {
  const has = w.entries.some((e) => e.exercise === exercise)
  return { ...w, type: 'strength', entries: has ? w.entries.map((e) => (e.exercise === exercise ? { ...e, sets: [...(replace ? [] : e.sets.filter((s) => s > 0)), ...sets] } : e)) : [...w.entries, { exercise, sets }] }
}

export function WorkoutDialog({ edit, counted, onClose }: { edit?: Workout; counted?: { exercise: Countable; sets: number[] }; onClose: () => void }) {
  const store = useStore()
  // ID nastane ob odprtju obrazca, zato dvojni dotik ne more ustvariti dveh treningov
  const [w, setW] = useState<Workout>(() => edit ?? start(counted))
  const [touched, setTouched] = useState(() => !!edit || !!counted || !!stored())
  const [counting, setCounting] = useState<Countable | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const up = (o: Partial<Workout>) => { setProblem(''); setTouched(true); const x = { ...w, ...o }; setW(x); if (!edit) keep(x) }
  const strength = w.type === 'strength', distance = w.type === 'walk' || w.type === 'run' || w.type === 'ride'
  const entry = (i: number, f: (e: Workout['entries'][0]) => Workout['entries'][0]) => up({ entries: w.entries.map((e, j) => (j === i ? f(e) : e)) })
  const clean: Workout = { ...w, entries: strength ? w.entries.map((e) => ({ ...e, sets: e.sets.filter((s) => s > 0) })).filter((e) => e.sets.length) : [], distanceKm: distance ? w.distanceKm : 0 }
  const total = repsOf(clean)
  const save = async () => {
    if (busy) return
    if (strength && !total) return setProblem('Vpiši vsaj eno serijo.')
    if (distance && !clean.distanceKm) return setProblem('Vpiši razdaljo v kilometrih.')
    if (!hasContent(clean)) return setProblem('Vpiši trajanje v minutah.')
    if (!w.date || w.date > today()) return setProblem('Izberi današnji ali pretekli datum.')
    setBusy(true)
    const stamp = new Date().toISOString()
    if (await store.saveWorkout({ ...clean, createdAt: w.createdAt || stamp, updatedAt: stamp })) { if (!edit) forget(); onClose() } else setBusy(false)
  }
  const n = (s: string, max: number) => Math.min(max, Math.max(0, parseFloat(s.replace(',', '.')) || 0))
  const free = (Object.keys(EXERCISES) as Exercise[]).find((x) => !w.entries.some((e) => e.exercise === x))
  return (
    <Dialog className="sheet" label={edit ? 'Uredi trening' : 'Zabeleži trening'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
        <header><h2>{edit ? 'Uredi trening' : 'Nov trening'}</h2><button type="button" className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
        <fieldset className="chips"><legend>Vrsta</legend>
          {(Object.keys(TYPES) as WorkoutType[]).map((t) => <button type="button" key={t} aria-pressed={w.type === t} onClick={() => up({ type: t })}>{TYPES[t]}</button>)}
        </fieldset>
        {strength && w.entries.map((e, i) => (
          <div className="exercise" key={i}>
            <div className="row">
              <select id={`vaja-${i}`} aria-label="Vaja" value={e.exercise} onChange={(x) => entry(i, (q) => ({ ...q, exercise: x.target.value as Exercise }))}>
                {(Object.keys(EXERCISES) as Exercise[]).map((x) => <option key={x} value={x} disabled={x !== e.exercise && w.entries.some((q) => q.exercise === x)}>{EXERCISES[x]}</option>)}
              </select>
              {w.entries.length > 1 && <button type="button" className="link" onClick={() => up({ entries: w.entries.filter((_, j) => j !== i) })}>Odstrani</button>}
            </div>
            {e.sets.map((s, j) => (
              <div className="set" key={j}>
                <label htmlFor={`serija-${i}-${j}`}>{j + 1}. serija</label>
                <button type="button" className="round" aria-label="Ena manj" onClick={() => entry(i, (q) => ({ ...q, sets: q.sets.map((v, k) => (k === j ? Math.max(0, v - 1) : v)) }))}><Icon d={ICONS.minus} /></button>
                <input id={`serija-${i}-${j}`} inputMode="numeric" value={s || ''} placeholder="0" onChange={(x) => entry(i, (q) => ({ ...q, sets: q.sets.map((v, k) => (k === j ? Math.round(n(x.target.value, 2000)) : v)) }))} />
                <button type="button" className="round" aria-label="Ena več" onClick={() => entry(i, (q) => ({ ...q, sets: q.sets.map((v, k) => (k === j ? v + 1 : v)) }))}><Icon d={ICONS.add} /></button>
                <button type="button" className="link quiet" aria-label={`Izbriši ${j + 1}. serijo`} disabled={e.sets.length === 1} onClick={() => entry(i, (q) => ({ ...q, sets: q.sets.filter((_, k) => k !== j) }))}><Icon d={ICONS.close} /></button>
              </div>
            ))}
            <div className="row"><button type="button" className="btn small" onClick={() => entry(i, (q) => ({ ...q, sets: [...q.sets, q.sets.at(-1) ?? 10] }))}>Dodaj serijo</button>
              {isCountable(e.exercise) && <button type="button" className="btn small" onClick={() => setCounting(e.exercise as Countable)}><Icon d={ICONS.camera} />Štej samodejno</button>}</div>
          </div>
        ))}
        {strength && free && <button type="button" className="link" onClick={() => up({ entries: [...w.entries, { exercise: free, sets: [10] }] })}>Dodaj drugo vajo</button>}
        <div className="fields">
          {distance && <label>Razdalja (km)<Decimal id="razdalja" value={w.distanceKm} max={500} onChange={(v) => up({ distanceKm: v })} /></label>}
          <label>Trajanje (min){strength || distance ? <small> neobvezno</small> : null}<input id="trajanje" inputMode="numeric" value={w.minutes || ''} onChange={(e) => up({ minutes: Math.round(n(e.target.value, 1440)) })} /></label>
          <label>Datum<input id="datum" type="date" max={today()} value={w.date} onChange={(e) => up({ date: e.target.value })} /></label>
        </div>
        <label className="note">Opomba<small> neobvezno</small><input id="opomba" maxLength={140} value={w.note} onChange={(e) => up({ note: e.target.value })} /></label>
        {problem && <p className="problem" role="alert">{problem}</p>}
        <button className="btn primary" disabled={busy}>{edit ? 'Shrani spremembe' : total && strength ? `Zaključi trening: ${num(total)} ${repsWord(total)}` : 'Zaključi trening'}</button>
      </form>
      {counting && <CounterDialog exercise={counting} onClose={() => setCounting(null)} onDone={(x, sets) => { up(addSets(w, x, sets, !touched)); setCounting(null) }} />}
    </Dialog>
  )
}
/** Decimalno polje, ki sprejme vejico in piko. */
export function Decimal({ id, value, max, onChange }: { id: string; value: number; max: number; onChange: (v: number) => void }) {
  const [t, setT] = useState(value ? String(value).replace('.', ',') : '')
  return <input id={id} inputMode="decimal" value={t} onChange={(e) => { const s = e.target.value.replace(/[^\d.,]/g, ''); setT(s); onChange(Math.min(max, parseFloat(s.replace(',', '.')) || 0)) }} />
}
