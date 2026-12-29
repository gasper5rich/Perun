import { useEffect, useMemo, useState } from 'react'
import { addDays, formatDate, short, weekday } from '../domain/dates'
import { daysWord, exWord, NAMES, num } from '../domain/labels'
import { active, buildPlan, catchUpExtra, splitDay } from '../domain/plan'
import type { Exercise, Split } from '../domain/types'
import { useStore } from '../storage/store'
import { photosReady, usePhotos } from '../storage/photos'
import { Ladder, RampSlider } from '../ui/Ladder'
import { LogBox, SetList } from '../ui/LogBox'
import { Bar, Icon, ICONS, NumField, Seg } from '../ui/parts'
import { Statue, useCount } from '../ui/Statue'

const signed = (n: number) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : '0')
export function Dashboard({ onCount, onSettings }: { onCount: (e: Exercise) => void; onSettings: () => void }) {
  const { data, now, run } = useStore(), { challenge, state, plan } = run!
  const on = active(challenge), [pick, setPick] = useState<Exercise>(on[0]), e = on.includes(pick) ? pick : on[0], x = state.ex[e], photos = usePhotos(), ready = photosReady()
  const during = state.phase === 'during', todaySets = data.sets.filter((s) => s.date === now).length, left = Math.max(0, x.todayTarget - x.today)
  const kbToday = data.config.kbDays.includes(weekday(now)), kbDone = data.kettlebell.find((k) => k.date === now && Object.values(k.items).some((i) => i.done))
  return (
    <>
      <header className="hero">
        <Statue left={state.ex.pushups.ratio} right={state.ex.squats.ratio} storm={during ? on.reduce((a, k) => a + Math.min(1, state.ex[k].todayTarget ? state.ex[k].today / state.ex[k].todayTarget : 1), 0) / on.length : 0.6} />
        <div className="hero-top"><div><h1>Izziv Perun</h1><p>{state.phase === 'before' ? `Začetek čez ${state.daysToStart} ${daysWord(state.daysToStart)}` : during ? `Dan ${state.day + 1} od ${challenge.days}` : 'Izziv je končan'}</p></div><button className="round" aria-label="Nastavitve izziva" onClick={onSettings}><Icon d={ICONS.settings} /></button></div>
        <div className="hero-foot">
          <p className="days">{state.phase === 'before' ? `Od ${formatDate(challenge.start)} do ${formatDate(plan.end)}` : during ? `Še ${state.daysLeft} ${daysWord(state.daysLeft)} do ${formatDate(plan.end)}` : `Trajal je do ${formatDate(plan.end)}`}</p>
          <div className="counters">{on.map((k) => <Counter key={k} e={k} />)}</div>
        </div>
      </header>

      <section className="band today">
        <div className="head"><h2>{during ? 'Današnji cilj' : 'Beleženje'}</h2>{on.length > 1 && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
        {during ? <>
          <p className="goal-line"><b>{num(x.today)}</b> / {num(x.todayTarget)}<span>{left ? `še ${num(left)}` : 'opravljeno'}</span></p>
          <Bar kind={e} v={x.todayTarget ? x.today / x.todayTarget : 1} label="Današnji napredek" />
        </> : <p className="muted">{state.phase === 'before' ? `${challenge.count === 'all' ? 'Vsaka serija že šteje v skupno število.' : `V skupno število gredo serije od ${short(challenge.start)} naprej.`}${x.today ? ` Danes: ${num(x.today)}.` : ''}` : `Danes: ${num(x.today)}.`}</p>}
        <LogBox key={e} exercise={e} date={now} onCount={() => onCount(e)} />
        {todaySets > 0 && <details><summary>Današnje serije ({todaySets})</summary><SetList date={now} /></details>}
      </section>

      <LadderCard />
      {during && <Planner />}
      {during && <Balance />}

      {photos.length === 0 && ready && <a className="band kb-link photo-link" href="#slike"><Icon d={ICONS.camera} /><span>Naredi sliko pred izzivom<small>Na koncu jo boš primerjal s končno.</small></span><Icon d={ICONS.next} /></a>}
      {kbToday && !kbDone && <a className="band kb-link" href="#kettlebell"><Icon d={ICONS.kettlebell} /><span>Danes je na vrsti kettlebell</span><Icon d={ICONS.next} /></a>}
    </>
  )
}

function Counter({ e }: { e: Exercise }) {
  const { run } = useStore(), { state } = run!, s = state.ex[e], n = useCount(s.done), before = state.phase === 'before'
  return (
    <div className={e}><h2>{NAMES[e]}</h2>
      <p className="huge" aria-label={num(s.done)}>{num(n)}</p>
      <Bar kind={e} v={s.ratio} mark={before ? undefined : s.expected / s.goal} label={`${NAMES[e]}: napredek`} />
      <p className="pct"><b>{num(s.ratio * 100, 1)} %</b> od {num(s.goal)}</p>
      <p className={`bal ${s.balance < 0 ? 'minus' : 'plus'}`}>{s.balance === 0 ? (before ? '' : 'Po načrtu') : `${signed(s.balance)} ${s.balance < 0 ? 'za načrtom' : 'pred načrtom'}`}</p>
    </div>)
}
/** Lestvica je vidna ves čas; pred začetkom se drsnik shrani sproti, med izzivom šele po potrditvi. */
function LadderCard() {
  const { run, totals, now, saveConfig } = useStore(), { challenge, state } = run!, on = active(challenge), [pick, setPick] = useState<Exercise>(on[0]), e = on.includes(pick) ? pick : on[0]
  const [ramp, setRamp] = useState<number | null>(null), [open, setOpen] = useState(false), before = state.phase === 'before'
  const plan = useMemo(() => buildPlan({ ...challenge, ramp: ramp ?? challenge.ramp }), [challenge, ramp])
  useEffect(() => { if (!before || ramp === null || ramp === challenge.ramp) return; const id = setTimeout(() => void saveConfig({ challenge: { ...challenge, ramp } }), 350); return () => clearTimeout(id) }, [ramp]) // eslint-disable-line
  return (
    <section className="band"><div className="head"><h2>Lestvica</h2>{on.length > 1 && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
      <Ladder plan={plan} exercise={e} totals={totals} now={now} />
      {before || open ? <RampSlider value={ramp ?? challenge.ramp} plan={plan} exercise={e} onChange={setRamp} /> : <button className="link" onClick={() => setOpen(true)}>Prilagodi strmino</button>}
      {open && !before && <><p className="muted">Spremeni se ves načrt, zato se lahko spremeni tudi tvoj plus ali minus.</p><div className="row"><button className="btn primary" disabled={ramp === null || ramp === challenge.ramp} onClick={() => { void saveConfig({ challenge: { ...challenge, ramp: ramp! }, catchUp: null }); setOpen(false); setRamp(null) }}>Shrani lestvico</button><button className="btn" onClick={() => { setOpen(false); setRamp(null) }}>Prekliči</button></div></>}
    </section>)
}

/** Delilec dneva: današnji cilj razbije na bloke ali ure in sproti pokaže, kje si. */
function Planner() {
  const { data, run, addSets, now, saveConfig } = useStore(), { state, challenge } = run!, s = data.config.split, on = active(challenge)
  const target = { pushups: on.includes('pushups') ? state.ex.pushups.todayTarget : 0, squats: on.includes('squats') ? state.ex.squats.todayTarget : 0 }
  const rows = splitDay(target, s, new Date().getHours()), set = (o: Partial<Split>) => void saveConfig({ split: { ...s, ...o } })
  const done = (i: number) => on.every((e) => state.ex[e].today >= rows[i].upTo[e]), next = rows.findIndex((_, i) => !done(i)), finished = rows.filter((_, i) => done(i)).length
  const missing = (i: number, e: Exercise) => Math.max(0, Math.min(rows[i].amount[e], rows[i].upTo[e] - state.ex[e].today))
  const due = rows.filter((r) => r.due).pop(), behind = due ? on.map((e) => [e, due.upTo[e] - state.ex[e].today] as const).filter(([, n]) => n > 0) : []
  const hours = Array.from({ length: 24 }, (_, h) => h)
  return (
    <section className="band planner">
      <div className="head"><h2>Razpored dneva</h2><Seg label="Način delitve" value={s.mode} onChange={(mode) => set({ mode })} options={[['blocks', 'Bloki'], ['hours', 'Ure']]} /></div>
      {s.mode === 'blocks' ? <div className="stepper"><span>Število blokov</span><button className="round" aria-label="Manj blokov" disabled={s.count <= 1} onClick={() => set({ count: s.count - 1 })}><Icon d={ICONS.minus} /></button><b>{s.count}</b><button className="round" aria-label="Več blokov" disabled={s.count >= 40} onClick={() => set({ count: s.count + 1 })}><Icon d={ICONS.add} /></button></div>
        : <div className="fields"><label>Od<select id="ura-od" value={s.from} onChange={(e) => { const from = +e.target.value; set({ from, to: Math.max(from, s.to) }) }}>{hours.map((h) => <option key={h} value={h}>{h}:00</option>)}</select></label><label>Do<select id="ura-do" value={s.to} onChange={(e) => { const to = +e.target.value; set({ to, from: Math.min(to, s.from) }) }}>{hours.map((h) => <option key={h} value={h}>{h}:00</option>)}</select></label></div>}
      <p className="split-sum">{rows.length} × {on.map((e) => { const a = rows.map((r) => r.amount[e]), lo = Math.min(...a), hi = Math.max(...a); return `${lo === hi ? num(hi) : `${num(lo)}–${num(hi)}`} ${exWord(e, hi)}` }).join(' in ')}</p>
      <p className="muted">{next < 0 ? 'Vsi bloki so opravljeni.' : `Opravljeno ${finished} od ${rows.length}, ostane ${on.map((e) => `${num(Math.max(0, target[e] - state.ex[e].today))} ${exWord(e, Math.max(0, target[e] - state.ex[e].today))}`).join(' in ')}.`}{behind.length > 0 && ` Do te ure manjka ${behind.map(([e, n]) => `${num(n)} ${exWord(e, n)}`).join(' in ')}.`}</p>
      <ol className="blocks">{rows.map((r, i) => <li key={r.label} className={`${done(i) ? 'done' : ''} ${i === next ? 'next' : ''} ${r.due && !done(i) ? 'due' : ''}`}>
        <span>{r.label}</span><span>{on.map((e) => <i key={e} className={e}>{num(r.amount[e])}</i>)}</span>
        {done(i) ? <Icon d={ICONS.check} /> : i === next ? <button className="btn" onClick={() => void addSets(on.map((e) => ({ date: now, exercise: e, reps: missing(i, e), variant: data.config.variant[e], note: '', auto: false })), `Zabeleženo: ${on.filter((e) => missing(i, e)).map((e) => `${missing(i, e)} ${exWord(e, missing(i, e))}`).join(' in ')}`)}>Zabeleži</button> : <span />}
      </li>)}</ol>
    </section>
  )
}

/** Plus in minus glede na načrt ter dodatek, s katerim se zaostanek poravna. */
function Balance() {
  const { data, run, now, saveConfig } = useStore(), { state, challenge } = run!, on = active(challenge), cu = data.config.catchUp
  const [days, setDays] = useState(7), n = Math.max(1, Math.min(days, state.daysLeft)), extra = catchUpExtra(state, n), late = on.filter((e) => state.ex[e].balance < 0)
  const live = cu && now >= cu.start && now < addDays(cu.start, cu.days)
  return (
    <section className="band">
      <h2>Plus in minus</h2>
      <dl className="balance">{on.map((e) => { const s = state.ex[e]; return <div key={e}><dt><i className={e} />{NAMES[e]}</dt><dd className={s.balance < 0 ? 'minus' : 'plus'}>{signed(s.balance)}</dd><dd className="muted">{s.neededPerDay ? `od jutri povprečno ${num(s.neededPerDay)} na dan do cilja` : (s.done >= s.goal ? 'cilj je dosežen' : `do cilja manjka še ${num(s.goal - s.done)}`)}</dd></div> })}</dl>
      {live ? <p className="note">Do {short(addDays(cu.start, cu.days - 1))} imaš v dnevnem cilju dodatek: {on.filter((e) => cu.extra[e]).map((e) => `+${num(cu.extra[e])} ${exWord(e, cu.extra[e])}`).join(', ')}. <button className="link" onClick={() => void saveConfig({ catchUp: null })}>Odstrani</button></p>
        : late.length > 0 ? <div className="catch">
          <div className="own"><label>Poravnaj v toliko dneh<NumField id="poravnaj" value={days} max={state.daysLeft} onChange={(v) => setDays(Math.round(v))} /></label></div>
          <p>{late.map((e) => `+${num(extra[e])} ${exWord(e, extra[e])}`).join(' in ')} na dan do {short(addDays(now, n - 1))}</p>
          <button className="btn" onClick={() => void saveConfig({ catchUp: { start: now, days: n, extra } })}>Dodaj k dnevnemu cilju</button>
        </div> : <p className="muted">Nimaš zaostanka.</p>}
    </section>
  )
}
