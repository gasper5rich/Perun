import { useState } from 'react'
import { addDays, short } from '../domain/dates'
import { exWord, NAMES, num, signed } from '../domain/labels'
import { active, catchUpExtra, splitDay } from '../domain/plan'
import type { Exercise, Split } from '../domain/types'
import { useStore } from '../storage/store'
import { Reminders } from './Reminders'
import { Icon, ICONS, NumField, Seg } from './parts'

/** Delilec dneva: današnji cilj razbije na bloke ali ure in sproti pokaže, kje si. */
export function Planner() {
  const { data, run, addSets, now, saveConfig } = useStore(), { state, challenge } = run!, s = data.config.split, on = active(challenge)
  const target = { pushups: on.includes('pushups') ? state.ex.pushups.todayTarget : 0, squats: on.includes('squats') ? state.ex.squats.todayTarget : 0 }
  const rows = splitDay(target, s, new Date().getHours()), set = (o: Partial<Split>) => void saveConfig({ split: { ...s, ...o } })
  const done = (i: number) => on.every((e) => state.ex[e].today >= rows[i].upTo[e]), next = rows.findIndex((_, i) => !done(i)), finished = rows.filter((_, i) => done(i)).length
  const missing = (i: number, e: Exercise) => Math.max(0, Math.min(rows[i].amount[e], rows[i].upTo[e] - state.ex[e].today))
  const due = rows.filter((r) => r.due).pop(), behind = due ? on.map((e) => [e, due.upTo[e] - state.ex[e].today] as const).filter(([, n]) => n > 0) : []
  const hours = Array.from({ length: 24 }, (_, h) => h)
  return (
    <div className="planner stack">
      <div className="head"><p className="muted">Kako si razdeliš dan?</p><Seg label="Način delitve" value={s.mode} onChange={(mode) => set({ mode })} options={[['blocks', 'Bloki'], ['hours', 'Ure']]} /></div>
      {s.mode === 'blocks' ? <div className="stepper"><span>Število blokov</span><button className="round" aria-label="Manj blokov" disabled={s.count <= 1} onClick={() => set({ count: s.count - 1 })}><Icon d={ICONS.minus} /></button><b>{s.count}</b><button className="round" aria-label="Več blokov" disabled={s.count >= 40} onClick={() => set({ count: s.count + 1 })}><Icon d={ICONS.add} /></button></div>
        : <div className="fields"><label>Od<select id="ura-od" value={s.from} onChange={(e) => { const from = +e.target.value; set({ from, to: Math.max(from, s.to) }) }}>{hours.map((h) => <option key={h} value={h}>{h}:00</option>)}</select></label><label>Do<select id="ura-do" value={s.to} onChange={(e) => { const to = +e.target.value; set({ to, from: Math.min(to, s.from) }) }}>{hours.map((h) => <option key={h} value={h}>{h}:00</option>)}</select></label></div>}
      <Reminders />
      <p className="split-sum">{rows.length} × {on.map((e) => { const a = rows.map((r) => r.amount[e]), lo = Math.min(...a), hi = Math.max(...a); return `${lo === hi ? num(hi) : `${num(lo)}–${num(hi)}`} ${exWord(e, hi)}` }).join(' in ')}</p>
      <p className="muted">{next < 0 ? 'Vsi bloki so opravljeni.' : `Opravljeno ${finished} od ${rows.length}, ostane ${on.map((e) => `${num(Math.max(0, target[e] - state.ex[e].today))} ${exWord(e, Math.max(0, target[e] - state.ex[e].today))}`).join(' in ')}.`}{behind.length > 0 && ` Do te ure manjka ${behind.map(([e, n]) => `${num(n)} ${exWord(e, n)}`).join(' in ')}.`}</p>
      <ol className="blocks">{rows.map((r, i) => <li key={r.label} className={`${done(i) ? 'done' : ''} ${i === next ? 'next' : ''} ${r.due && !done(i) ? 'due' : ''}`}>
        <span>{r.label}</span><span>{on.map((e) => <i key={e} className={e}>{num(r.amount[e])}</i>)}</span>
        {done(i) ? <Icon d={ICONS.check} /> : i === next ? <button className="btn" onClick={() => void addSets(on.map((e) => ({ date: now, exercise: e, reps: missing(i, e), variant: data.config.variant[e], note: '', auto: false })), `Zabeleženo: ${on.filter((e) => missing(i, e)).map((e) => `${missing(i, e)} ${exWord(e, missing(i, e))}`).join(' in ')}`)}>Zabeleži</button> : <span />}
      </li>)}</ol>
    </div>
  )
}

/** Plus in minus glede na načrt ter dodatek, s katerim se zaostanek poravna. */
export function Balance() {
  const { data, run, now, saveConfig } = useStore(), { state, challenge } = run!, on = active(challenge), cu = data.config.catchUp
  const [days, setDays] = useState(7), n = Math.max(1, Math.min(days, state.daysLeft)), extra = catchUpExtra(state, n), late = on.filter((e) => state.ex[e].balance < 0)
  const live = cu && now >= cu.start && now < addDays(cu.start, cu.days)
  return (
    <div className="stack">
      <dl className="balance">{on.map((e) => { const s = state.ex[e]; return <div key={e}><dt><i className={e} />{NAMES[e]}<small>{num(s.done)} od {num(s.goal)}</small></dt><dd className={s.balance < 0 ? 'minus' : 'plus'}>{signed(s.balance)}</dd><dd className="muted">{s.neededPerDay ? `od jutri povprečno ${num(s.neededPerDay)} na dan do cilja` : (s.done >= s.goal ? 'cilj je dosežen' : `do cilja manjka še ${num(s.goal - s.done)}`)}</dd></div> })}</dl>
      {live ? <p className="note">Do {short(addDays(cu.start, cu.days - 1))} imaš v dnevnem cilju dodatek: {on.filter((e) => cu.extra[e]).map((e) => `+${num(cu.extra[e])} ${exWord(e, cu.extra[e])}`).join(', ')}. <button className="link" onClick={() => void saveConfig({ catchUp: null })}>Odstrani</button></p>
        : late.length > 0 ? <div className="catch">
          <div className="own"><label>Poravnaj v toliko dneh<NumField id="poravnaj" value={days} max={state.daysLeft} onChange={(v) => setDays(Math.round(v))} /></label></div>
          <p>{late.map((e) => `+${num(extra[e])} ${exWord(e, extra[e])}`).join(' in ')} na dan do {short(addDays(now, n - 1))}</p>
          <button className="btn" onClick={() => void saveConfig({ catchUp: { start: now, days: n, extra } })}>Dodaj k dnevnemu cilju</button>
        </div> : <p className="muted">Nimaš zaostanka.</p>}
    </div>
  )
}
