import { useState } from 'react'
import { addDays, formatDate, short, weekday, weekStart } from '../domain/dates'
import { KB, num, WEEKDAYS } from '../domain/labels'
import type { KbItem, KbSession } from '../domain/types'
import { useStore } from '../storage/store'
import { Move, MoveSheet } from '../ui/Moves'
import { Icon, ICONS, NumField } from '../ui/parts'

const did = (s?: KbSession) => !!s && Object.values(s.items).some((i) => i.done)
export function Kettlebell() {
  const { data, now, saveKb, removeKb, saveConfig } = useStore()
  const [date, setDate] = useState(now), [show, setShow] = useState<string | null>(null), shown = KB.find((k) => k.id === show), monday = weekStart(date), plan = data.config.kbDays
  const at = (d: string) => data.kettlebell.find((k) => k.date === d), cur = at(date)
  // teže in serije se predlagajo iz zadnjega treninga pred tem dnem
  const last = data.kettlebell.filter((k) => k.date < date && did(k)).sort((a, b) => b.date.localeCompare(a.date))[0]
  const items: Record<string, KbItem> = Object.fromEntries(KB.map((k) => [k.id, cur?.items[k.id] ?? { ...(last?.items[k.id] ?? { kg: k.kg, sets: k.sets, reps: k.reps }), done: false }]))
  const save = (id: string, o: Partial<KbItem>) => { const next = { ...items, [id]: { ...items[id], ...o } }; void saveKb({ date, items: next }) }
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i)), count = week.filter((d) => did(at(d))).length
  const past = data.kettlebell.filter(did).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  return (
    <>
      <header className="page-top kb-top"><div><h1>Kettlebell</h1><p>{count} od {plan.length} ta teden</p></div><div className="bell" aria-hidden="true"><img src="art/kettlebell.webp" alt="" /><b>{num(items.swing.kg, 1)}</b></div></header><section className="band">
        <div className="week-nav"><button className="round" aria-label="Prejšnji teden" onClick={() => setDate(addDays(date, -7))}><Icon d={ICONS.back} /></button><p>{short(week[0])}–{short(week[6])}</p><button className="round" aria-label="Naslednji teden" disabled={addDays(monday, 7) > now} onClick={() => setDate(addDays(date, 7) > now ? now : addDays(date, 7))}><Icon d={ICONS.next} /></button></div>
        <div className="week">{week.map((d, i) => <button key={d} disabled={d > now} aria-pressed={d === date} className={`${did(at(d)) ? 'done' : ''} ${plan.includes(i) ? 'plan' : ''}`} onClick={() => setDate(d)} aria-label={`${formatDate(d)}${did(at(d)) ? ', opravljeno' : plan.includes(i) ? ', v načrtu' : ''}`}><span>{WEEKDAYS[i]}</span><i>{did(at(d)) && <Icon d={ICONS.check} />}</i></button>)}</div>
      </section>
      <section className="band"><div className="head"><h2>{date === now ? 'Danes' : formatDate(date, { weekday: true })}</h2>{cur && <button className="link" onClick={() => void removeKb(date)}>Počisti</button>}</div>
        <ul className="kb">{KB.map((k) => { const it = items[k.id]; return <li key={k.id} className={it.done ? 'done' : ''}>
          <button className="kb-name" role="checkbox" aria-checked={it.done} onClick={() => save(k.id, { done: !it.done })}><span className="tick">{it.done && <Icon d={ICONS.check} />}</span><span>{k.name}{k.id === 'halo' && <small>za ogrevanje</small>}</span></button>
          <button className="kb-move" onClick={() => setShow(k.id)} aria-label={`${k.name}: pokaži izvedbo`}><Move id={k.id} /></button>
          <div className="kb-row">
            <div className="kg"><button className="round" aria-label={`${k.name}: manj teže`} onClick={() => save(k.id, { kg: Math.max(0, it.kg - 1) })}><Icon d={ICONS.minus} /></button><NumField id={`kg-${k.id}`} label={`${k.name}: teža v kilogramih`} decimal value={it.kg} max={100} onChange={(kg) => save(k.id, { kg })} /><span>kg</span><button className="round" aria-label={`${k.name}: več teže`} onClick={() => save(k.id, { kg: it.kg + 1 })}><Icon d={ICONS.add} /></button></div>
            <div className="sr-row"><NumField id={`serije-${k.id}`} label={`${k.name}: serije`} value={it.sets} max={30} onChange={(sets) => save(k.id, { sets })} /><span>×</span><NumField id={`pon-${k.id}`} label={`${k.name}: ${k.unit}`} value={it.reps} max={500} onChange={(reps) => save(k.id, { reps })} /><span>{k.unit}</span></div>
          </div></li> })}</ul>
      </section>
      {shown && <MoveSheet id={shown.id} name={shown.name} onClose={() => setShow(null)} />}
      <section className="band"><h2>Moji dnevi</h2><div className="chips days" role="group" aria-label="Dnevi v tednu">{WEEKDAYS.map((w, i) => <button key={w} aria-pressed={plan.includes(i)} onClick={() => void saveConfig({ kbDays: plan.includes(i) ? plan.filter((x) => x !== i) : [...plan, i].sort() })}>{w}</button>)}</div></section>
      {past.length > 0 && <section className="band"><h2>Zadnji treningi</h2><ul className="kb-past">{past.map((s) => <li key={s.date}><button onClick={() => { setDate(s.date); scrollTo(0, 0) }}><b>{`${WEEKDAYS[weekday(s.date)]}, ${short(s.date)}`}</b><span>{KB.filter((k) => s.items[k.id]?.done).map((k) => `${k.name} ${num(s.items[k.id].kg, 1)} kg`).join(', ')}</span></button></li>)}</ul></section>}
    </>
  )
}
