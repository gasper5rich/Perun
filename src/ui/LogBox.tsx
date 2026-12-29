import { useState } from 'react'
import { exWord, NAMES, num, QUICK_NOTES, VARIANTS, variantLabel } from '../domain/labels'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { Move, MOVES, PushupPicker } from './Moves'
import { Dialog, Icon, ICONS, NumField } from './parts'

/** Hitro beleženje serije za poljuben dan. */
export function LogBox({ exercise: e, date, rest = 0, onAdded }: { exercise: Exercise; date: string; /** koliko manjka do dnevnega cilja */ rest?: number; onAdded?: () => void }) {
  const { addSets, data, saveConfig } = useStore()
  const [own, setOwn] = useState(0), [note, setNote] = useState(''), [open, setOpen] = useState(false)
  const variant = data.config.variant[e], choose = (k: string) => void saveConfig({ variant: { ...data.config.variant, [e]: k } })
  const add = async (reps: number) => {
    // polje počistimo takoj, da hiter naslednji vnos ne izgine
    const text = note.trim()
    setOwn(0); setNote('')
    if (!(await addSets([{ date, exercise: e, reps, variant, note: text, auto: false }], `+${reps} ${exWord(e, reps)}`))) { setOwn(reps); setNote(text) } else onAdded?.()
  }
  return (
    <div className={`logbox ${e}`}>
      {e === 'pushups' && <PushupPicker value={VARIANTS.pushups.some((v) => v[0] === variant) ? variant : 'classic'} onChange={choose} />}
      <div className="quick">
        {[10, 20, 25, 50, 100].map((n) => <button key={n} onClick={() => void add(n)} aria-label={`Dodaj ${n} ${exWord(e, n)}`}>+{n}</button>)}
        {rest > 0 && <button className="rest" onClick={() => void add(rest)} aria-label={`Dodaj vse do cilja: ${rest}`}><small>Do cilja</small>+{num(rest)}</button>}
      </div>
      <form className="own" onSubmit={(x) => { x.preventDefault(); if (own) void add(own) }}><NumField id={`vnos-${e}-${date}`} label="Poljubno število ponovitev" hint="Poljubno število" value={own} max={2000} onChange={(v) => setOwn(Math.round(v))} /><button className="btn" disabled={!own}>Dodaj</button></form>
      <button className="link opts" aria-expanded={open} onClick={() => setOpen(!open)}>{e === 'pushups' ? (note ? `»${note}«` : 'Opomba k seriji') : `${variantLabel(e, variant)}${note ? `, »${note}«` : ''}`}<span>{open ? 'Skrij' : e === 'pushups' ? (note ? 'Uredi' : 'Dodaj') : 'Različica in opomba'}</span></button>
      {open && <div className="opts-body">
        {e !== 'pushups' && <div className="chips" role="group" aria-label="Različica">{VARIANTS[e].map(([k, l]) => <button key={k} aria-pressed={k === variant} onClick={() => choose(k)}>{l}</button>)}</div>}
        <label>Opomba k naslednji seriji<input id={`opomba-${e}-${date}`} maxLength={100} value={note} onChange={(x) => setNote(x.target.value)} /></label>
        <div className="chips small" role="group" aria-label="Pogoste opombe">{QUICK_NOTES.map((q) => <button key={q} aria-pressed={note === q} onClick={() => setNote(note === q ? '' : q)}>{q}</button>)}</div>
      </div>}
    </div>
  )
}
/** Serije enega dne; vsako je mogoče popraviti ali izbrisati. */
export function SetList({ date }: { date: string }) {
  const { data, updateSet, removeSets } = useStore()
  const [edit, setEdit] = useState<string | null>(null)
  const list = data.sets.filter((s) => s.date === date).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), cur = list.find((s) => s.id === edit)
  if (!list.length) return <p className="muted">Ta dan še ni zabeleženih serij.</p>
  return <>
    <ul className="sets">{list.map((s) => <li key={s.id}><button onClick={() => setEdit(s.id)} aria-label={`Uredi: ${s.reps} ${exWord(s.exercise, s.reps)}`}>
      <i className={s.exercise} /><b>{num(s.reps)}</b><span>{NAMES[s.exercise].toLowerCase()}, {variantLabel(s.exercise, s.variant).toLowerCase()}{s.note && <em>{s.note}</em>}</span>{s.exercise === 'pushups' && MOVES[s.variant] && <Move id={s.variant} play={false} />}<time>{new Date(s.createdAt).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })}</time></button></li>)}</ul>
    {cur && <Dialog className="sheet" label="Uredi serijo" onClose={() => setEdit(null)}><EditSet key={cur.id} s={cur} onSave={(s) => { void updateSet(s); setEdit(null) }} onDelete={() => { void removeSets([cur.id]); setEdit(null) }} onClose={() => setEdit(null)} /></Dialog>}
  </>
}
function EditSet({ s, onSave, onDelete, onClose }: { s: import('../domain/types').SetEntry; onSave: (s: import('../domain/types').SetEntry) => void; onDelete: () => void; onClose: () => void }) {
  const [v, setV] = useState(s)
  return <form className="body" onSubmit={(e) => { e.preventDefault(); if (v.reps > 0) onSave({ ...v, note: v.note.trim() }) }}>
    <header><h2>Uredi serijo</h2><button type="button" className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
    <label>{NAMES[s.exercise]}<NumField id="uredi-ponovitve" value={v.reps} max={2000} onChange={(reps) => setV({ ...v, reps: Math.round(reps) })} /></label>
    {s.exercise === 'pushups' ? <PushupPicker value={v.variant} onChange={(k) => setV({ ...v, variant: k })} /> : <div className="chips" role="group" aria-label="Različica">{VARIANTS[s.exercise].map(([k, l]) => <button type="button" key={k} aria-pressed={k === v.variant} onClick={() => setV({ ...v, variant: k })}>{l}</button>)}</div>}
    <label>Opomba<input id="uredi-opomba" maxLength={100} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></label>
    <button className="btn primary" disabled={!v.reps}>Shrani</button><button type="button" className="link danger" onClick={onDelete}>Izbriši serijo</button>
  </form>
}
