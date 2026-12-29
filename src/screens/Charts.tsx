import { useState } from 'react'
import { addDays, short } from '../domain/dates'
import { daysWord, KB, NAMES, num, VARIANTS } from '../domain/labels'
import { active, NONE } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { Frame, niceTicks } from '../ui/Chart'
import { Move } from '../ui/Moves'
import { Seg } from '../ui/parts'

const COLOR: Record<Exercise, string> = { pushups: 'var(--c-push)', squats: 'var(--c-squat)' }
export function Charts() {
  const { run, totals, now, data } = useStore(), { challenge, plan, state } = run!, on = active(challenge)
  const [pick, setPick] = useState<Exercise>(on[0]), [range, setRange] = useState<'14' | 'all'>('14'), [kb, setKb] = useState('swing')
  const e = on.includes(pick) ? pick : on[0], N = challenge.days, last = state.phase === 'before' ? -1 : Math.min(N - 1, state.day)
  const per = plan.dates.map((d) => (totals.get(d) ?? NONE)[e]), cum: number[] = []
  // kar je bilo narejeno pred začetkom, je že v izhodišču krivulje
  let prior = 0; if (challenge.count === 'all') for (const [d, t] of totals) if (d < challenge.start) prior += t[e]
  for (let i = 0, s = prior; i <= last; i++) cum.push((s += per[i]))
  const s = state.ex[e], first = per.findIndex((n) => n > 0)
  // tempo zadnjih 7 končanih dni; pred tem ni dovolj podatkov za napoved
  const full = per.slice(Math.max(0, last - 7), Math.max(0, last)), pace = full.length ? full.reduce((a, b) => a + b, 0) / full.length : 0
  const best = Math.max(0, ...per), left = s.goal - s.done, eta = left <= 0 ? 'dosežen' : pace > 0 && full.length >= 3 ? `${short(addDays(now, Math.ceil(left / pace)))} ${addDays(now, Math.ceil(left / pace)).slice(0, 4)}` : '–'
  let streak = 0; for (let i = per[last] >= plan.daily[e][last] ? last : last - 1; i >= 0 && per[i] >= plan.daily[e][i]; i--) streak++
  const top = Math.max(s.goal, cum[last] ?? 0), ticks = niceTicks(top, 5), xAt = (i: number) => (N > 1 ? i / (N - 1) : 0)
  const target = [0, ...plan.cumulative[e]]
  const day = (k: string) => (N > 300 ? `${short(k)} ${k.slice(0, 4)}` : short(k)), marks = (a: number[]) => [...new Set(a)]
  // dnevni stolpci; dolg izziv se v celoti pokaže kot povprečje po blokih
  const few = range === '14' || N <= 14, from = few ? Math.max(0, Math.min(N - 14, Math.max(0, last - 13))) : 0, wide = !few && N > 120
  const bars = wide ? plan.blocks.map((b) => { const end = Math.min(b.to, last), n = end - b.from + 1; return { t: `${short(b.start)}–${day(b.end)}`, x: day(b.start), v: n > 0 ? per.slice(b.from, end + 1).reduce((a, v) => a + v, 0) / n : 0, goal: b.total[e] / (b.to - b.from + 1) } })
    : Array.from({ length: few ? Math.min(14, N) : N }, (_, k) => ({ t: day(plan.dates[from + k]), x: short(plan.dates[from + k]), v: per[from + k], goal: plan.daily[e][from + k] }))
  const B = bars.length, dTicks = niceTicks(Math.max(...bars.map((b) => Math.max(b.v, b.goal)), 1), 3)
  const inside = data.sets.filter((q) => q.exercise === e && (challenge.count === 'all' || q.date >= challenge.start)), all = inside.reduce((a, q) => a + q.reps, 0), variants = VARIANTS[e].map(([k, l]) => ({ k, l, n: inside.filter((q) => q.variant === k).reduce((a, q) => a + q.reps, 0) })).filter((v) => v.n).sort((a, b) => b.n - a.n)
  const w = data.kettlebell.filter((k) => k.items[kb]?.done).sort((a, b) => a.date.localeCompare(b.date)), kgTop = Math.max(...w.map((k) => k.items[kb].kg), 1), kTicks = niceTicks(kgTop, 3)
  return (
    <>
      <section className="band"><div className="head"><h2>Pregled</h2>{on.length > 1 && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
        <dl className="tiles"><div><dt>Povprečje 7 dni</dt><dd>{num(pace)}</dd></div><div><dt>Najboljši dan</dt><dd>{num(best)}</dd></div><div><dt>Niz po načrtu</dt><dd>{streak} <small>{daysWord(streak)}</small></dd></div><div><dt>Cilj ob tem tempu</dt><dd className="date">{eta}</dd></div></dl></section>
      <section className="band"><h2>Pot do {num(s.goal)}</h2>
        <p className="key"><span><i style={{ background: COLOR[e] }} />Opravljeno</span><span><i className="dash" />Načrt</span></p>
        <Frame height={260} max={ticks[ticks.length - 1]} ticks={ticks} label={`Kumulativa: ${num(s.done)} od načrtovanih ${num(s.expected)} do danes`} xs={marks([0, Math.floor((N - 1) / 2), N - 1]).map((i) => ({ at: xAt(i), text: day(plan.dates[i]) }))}
          tip={(f) => { const i = Math.round(f * (N - 1)); return { at: xAt(i), title: day(plan.dates[i]), rows: <>{i <= last && <span>Opravljeno {num(cum[i])}</span>}<span>Načrt {num(plan.cumulative[e][i])}</span>{i <= last && <span>Razlika {cum[i] >= plan.cumulative[e][i] ? '+' : '−'}{num(Math.abs(cum[i] - plan.cumulative[e][i]))}</span>}</> } }}>
          {({ x, y }) => <><path className="ref" d={target.slice(1).map((v, i) => `${i ? 'L' : 'M'}${x(xAt(i))} ${y(v)}`).join('')} />
            {cum.length > 0 && <><path className="line" stroke={COLOR[e]} d={cum.map((v, i) => `${i ? 'L' : 'M'}${x(xAt(i))} ${y(v)}`).join('')} /><circle cx={x(xAt(last))} cy={y(cum[last])} r="5" fill={COLOR[e]} className="dot" /></>}</>}
        </Frame>{first < 0 && <p className="muted">{state.phase === 'before' ? `Krivulja se začne risati ${short(challenge.start)}.` : 'Krivulja se začne risati s prvo serijo.'}</p>}</section>
      <section className="band"><div className="head"><h2>{wide ? 'Povprečno na dan' : 'Po dnevih'}</h2>{N > 14 && <Seg label="Obdobje" value={range} onChange={setRange} options={[['14', '14 dni'], ['all', 'Ves izziv']]} />}</div>
        <p className="key"><span><i style={{ background: COLOR[e] }} />Opravljeno</span><span><i className="dash" />Dnevni cilj</span></p>
        <Frame height={200} max={dTicks[dTicks.length - 1]} ticks={dTicks} label="Ponovitve po dnevih v primerjavi z dnevnim ciljem" xs={marks([0, B >> 1, B - 1]).map((k) => ({ at: (k + 0.5) / B, text: bars[k].x }))}
          tip={(f) => { const k = Math.min(B - 1, Math.floor(f * B)); return { at: (k + 0.5) / B, title: bars[k].t, rows: <><span>Opravljeno {num(bars[k].v)}</span><span>Cilj {num(bars[k].goal)}</span></> } }}>
          {({ x, y, base }) => { const slot = x(1 / B) - x(0), bw = Math.max(1, Math.min(24, slot - 2)); return <>{bars.map((b, k) => { const h = base - y(b.v), cx = x((k + 0.5) / B) - bw / 2, r = Math.min(4, bw / 2, h); return h > 0 && <path key={k} fill={COLOR[e]} d={`M${cx} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} /> })}
            <path className="ref" d={bars.map((b, k) => `${k ? 'L' : 'M'}${x(k / B)} ${y(b.goal)}H${x((k + 1) / B)}`).join('')} /></> }}
        </Frame></section>
      {variants.length > 0 && <section className="band"><h2>Različice</h2><ul className={`hbars ${e}`}>{variants.map((v) => <li key={v.l}><span>{e === 'pushups' && <Move id={v.k} play={false} />}{v.l}</span><div><i style={{ width: `${(v.n / variants[0].n) * 100}%`, background: COLOR[e] }} /></div><b>{num((v.n / all) * 100)} %</b></li>)}</ul></section>}
      <section className="band"><h2>Teža kettlebella</h2><div className="chips" role="group" aria-label="Vaja">{KB.map((k) => <button key={k.id} aria-pressed={k.id === kb} onClick={() => setKb(k.id)}>{k.name}</button>)}</div>
        {w.length < 2 ? <p className="muted">Graf se pokaže po dveh zabeleženih treningih s to vajo.</p> : <Frame height={180} max={kTicks[kTicks.length - 1]} ticks={kTicks} label="Teža po treningih v kilogramih" xs={[w[0], w[w.length - 1]].map((k, i) => ({ at: i, text: short(k.date) }))}
          tip={(f) => { const i = Math.round(f * (w.length - 1)); return { at: i / (w.length - 1), title: short(w[i].date), rows: <span>{num(w[i].items[kb].kg, 1)} kg, {w[i].items[kb].sets} × {w[i].items[kb].reps}</span> } }}>
          {({ x, y }) => <><path className="line" stroke="var(--silver)" d={w.map((k, i) => `${i ? 'L' : 'M'}${x(i / (w.length - 1))} ${y(k.items[kb].kg)}`).join('')} />{w.length <= 30 && w.map((k, i) => <circle key={k.date} cx={x(i / (w.length - 1))} cy={y(k.items[kb].kg)} r="4" fill="var(--silver)" className="dot" />)}</>}
        </Frame>}</section>
    </>
  )
}
