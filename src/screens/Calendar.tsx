import { useState } from 'react'
import { formatDate, fromKey, short } from '../domain/dates'
import { daysWord, NAMES, num } from '../domain/labels'
import { active, blockMark, blockSize, dayStatus, NONE, type DayStatus } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { LogBox, SetList } from '../ui/LogBox'
import { Months } from '../ui/Months'
import { Bar, Dialog, Icon, ICONS, Seg } from '../ui/parts'

const STATUS: Record<DayStatus, string> = { done: 'opravljeno', partial: 'delno', missed: 'zamujeno', today: 'danes', future: 'prihodnje' }
export function Calendar({ onSettings }: { onSettings: () => void }) {
  const { run, totals, now, data, toggleMark } = useStore(), { challenge, plan } = run!, on = active(challenge)
  const [day, setDay] = useState<number | null>(null), [pick, setPick] = useState<Exercise>(on[0]), e = on.includes(pick) ? pick : on[0]
  const status = plan.dates.map((_, i) => dayStatus(challenge, plan, totals, i, now)), many = (s: DayStatus) => status.filter((x) => x === s).length
  const mark = (b: number) => blockMark(challenge, b), [view, setView] = useState<'months' | 'tens'>('months'), daily = blockSize(challenge.days) === 1
  const tens = Array.from({ length: Math.ceil(plan.dates.length / 10) }, (_, k) => k * 10), far = plan.dates.includes(now) && new Set(plan.dates.filter((d) => d <= now).map((d) => d.slice(0, 7))).size > 2
  const cell = (i: number, n: number) => { const d = plan.dates[i]; return <button key={d} className={`${status[i]} ${d === now ? 'now' : ''}`} onClick={() => setDay(i)} aria-label={`${formatDate(d)}: ${STATUS[status[i]]}`}>{n}</button> }
  return (
    <>
      <header className="page-top"><div><h1>Koledar</h1><p>{short(plan.dates[0])}{plan.end.slice(0, 4) !== challenge.start.slice(0, 4) && ` ${challenge.start.slice(0, 4)}`}–{formatDate(plan.end)}, {challenge.days} {daysWord(challenge.days)}</p></div><button className="btn" onClick={onSettings}>Spremeni</button></header><section className="band">
        <div className="head"><Seg label="Prikaz koledarja" value={view} onChange={setView} options={[['months', 'Po mesecih'], ['tens', 'Po 10 dni']]} />{far && <button className="link" onClick={() => document.querySelector('.cal .now, .months .now')?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>Na današnji dan</button>}</div>
        <p className="legend">{(['done', 'partial', 'missed', 'future'] as const).map((s) => <span key={s}><i className={s} />{STATUS[s]}{s !== 'future' && ` ${many(s)}`}</span>)}</p>
        {view === 'months' ? <Months dates={plan.dates} cell={cell} /> : <div className="cal">{tens.map((from) => <div key={from} role="group" aria-label={`Od dneva ${from + 1}`}><p>{short(plan.dates[from])}</p>{plan.dates.slice(from, from + 10).map((d, k) => cell(from + k, fromKey(d).getDate()))}</div>)}</div>}
      </section>
      <section className="band"><div className="head"><h2>{daily ? 'Dnevi' : 'Bloki'}</h2>{on.length > 1 && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
        <table><thead><tr><th>{daily ? 'Dan' : 'Blok'}</th><th>{daily ? 'Cilj' : 'Na dan'}</th><th>Opravljeno</th><th>Kumulativa</th><th><span className="sr">Odkljukano</span></th></tr></thead>
          <tbody>{plan.blocks.map((b) => {
            const done = plan.dates.slice(b.from, b.to + 1).reduce((s, d) => s + (totals.get(d) ?? NONE)[e], 0), full = on.every((k) => plan.dates.slice(b.from, b.to + 1).reduce((s, d) => s + (totals.get(d) ?? NONE)[k], 0) >= b.total[k]), ticked = full || data.marks.some((m) => m.id === mark(b.index)), current = now >= b.start && now <= b.end
            return <tr key={b.index} className={`${current ? 'now' : ''} ${ticked ? 'ok' : ''}`}><th scope="row">{b.index + 1}<small>{daily ? short(b.start) : `${short(b.start)}–${short(b.end)}`}</small></th><td>{num(b.daily[e])}</td><td>{num(done)}<small>od {num(b.total[e])}</small></td><td>{num(b.cumulative[e])}</td>
              <td><button className="tick" role="checkbox" aria-checked={ticked} aria-label={`Blok ${b.index + 1} opravljen`} disabled={full} onClick={() => void toggleMark(mark(b.index))}>{ticked && <Icon d={ICONS.check} />}</button></td></tr> })}</tbody></table>
        <p className="muted">{daily ? 'Dan' : 'Blok'} se odkljuka sam, ko so cilji doseženi. Lahko ga odkljukaš tudi ročno; števila se pri tem ne spremenijo.</p>
      </section>
      {day !== null && <DaySheet i={day} onMove={setDay} onClose={() => setDay(null)} />}
    </>
  )
}
function DaySheet({ i, onMove, onClose }: { i: number; onMove: (i: number) => void; onClose: () => void }) {
  const { run, totals, now, data, saveNote, addSets } = useStore(), { challenge, plan } = run!, on = active(challenge), date = plan.dates[i], t = totals.get(date) ?? NONE
  const [pick, setPick] = useState<Exercise>(on[0]), future = date > now, missing = on.filter((e) => t[e] < plan.daily[e][i])
  return (
    <Dialog className="sheet" label={formatDate(date)} onClose={onClose}><div className="body">
      <header><button className="round" aria-label="Prejšnji dan" disabled={i === 0} onClick={() => onMove(i - 1)}><Icon d={ICONS.back} /></button><h2>{formatDate(date, { weekday: true })}<small>Dan {i + 1}</small></h2><button className="round" aria-label="Naslednji dan" disabled={i === plan.dates.length - 1} onClick={() => onMove(i + 1)}><Icon d={ICONS.next} /></button><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
      {on.map((e) => <div key={e} className="day-row"><p><span>{NAMES[e]}</span><b>{num(t[e])} / {num(plan.daily[e][i])}</b></p><Bar kind={e} v={plan.daily[e][i] ? t[e] / plan.daily[e][i] : 1} label={NAMES[e]} /></div>)}
      {!future && <>
        {missing.length > 0 && <button className="btn" onClick={() => void addSets(missing.map((e) => ({ date, exercise: e, reps: plan.daily[e][i] - t[e], variant: data.config.variant[e], note: '', auto: false })), 'Dan je dopolnjen do cilja')}>Dopolni do cilja</button>}
        {on.length > 1 && <Seg label="Vaja" value={pick} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}
        <LogBox key={pick + date} exercise={pick} date={date} /><SetList date={date} />
      </>}
      <Note key={date} text={data.notes.find((n) => n.date === date)?.text ?? ''} onSave={(text) => void saveNote({ date, text })} />
    </div></Dialog>
  )
}
function Note({ text, onSave }: { text: string; onSave: (t: string) => void }) {
  const [v, setV] = useState(text)
  return <label>Opomba dneva<input id="opomba-dneva" maxLength={200} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v.trim() !== text && onSave(v.trim())} /></label>
}
