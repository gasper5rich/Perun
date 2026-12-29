import { useState } from 'react'
import { formatDate, weekday } from '../domain/dates'
import { daysWord, NAMES, num, signed, VARIANTS, variantLabel } from '../domain/labels'
import { active } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { photosReady, usePhotos } from '../storage/photos'
import { useStore } from '../storage/store'
import { Balance, Planner } from '../ui/DayPlan'
import { Move, moveId, moveName, VariantPicker } from '../ui/Moves'
import { SetList } from '../ui/LogBox'
import { Bar, Dialog, Icon, ICONS } from '../ui/parts'
import { Statue, useCount } from '../ui/Statue'

type Sheet = 'kind' | 'plan' | 'balance' | 'sets'
const TITLE: Record<Sheet, string> = { kind: 'Katere delaš?', plan: 'Razpored dneva', balance: 'Plus in minus', sets: 'Današnje serije' }
/** Domači zaslon odgovori na tri vprašanja: koliko danes, kje je kip, kako začnem. */
export function Today({ exercise: e, onExercise, onCount, onLog }: { exercise: Exercise; onExercise: (e: Exercise) => void; onCount: () => void; onLog: () => void }) {
  const { data, now, run, saveConfig } = useStore(), { challenge, state, plan } = run!, on = active(challenge), during = state.phase === 'during', [sheet, setSheet] = useState<Sheet | null>(null)
  const variant = VARIANTS[e].some((v) => v[0] === data.config.variant[e]) ? data.config.variant[e] : VARIANTS[e][0][0]
  const photos = usePhotos(), noPhoto = photosReady() && !photos.length, sets = data.sets.filter((s) => s.date === now).length
  const kb = data.config.kbDays.includes(weekday(now)) && !data.kettlebell.some((k) => k.date === now && Object.values(k.items).some((i) => i.done))
  const total = on.reduce((a, k) => a + Math.min(1, state.ex[k].ratio), 0) / on.length, today = during ? on.reduce((a, k) => a + Math.min(1, state.ex[k].todayTarget ? state.ex[k].today / state.ex[k].todayTarget : 1), 0) / on.length : 0.6
  const one = on.length === 1 ? on[0] : null, percent = useCount(Math.round(total * 1000)) / 10
  return (
    <div className="home">
      <button className="stage" onClick={() => setSheet('balance')} aria-label={`Kip je dokončan ${num(total * 100, 1)} odstotkov. ${on.map((k) => `${NAMES[k]}: ${num(state.ex[k].done)} od ${num(state.ex[k].goal)}, ${signed(state.ex[k].balance)} glede na načrt`).join('. ')}. Pokaži podrobnosti.`}>
        <Statue left={state.ex[one ?? 'pushups'].ratio} right={state.ex[one ?? 'squats'].ratio} storm={today} only={one ? (one === 'pushups' ? 'gold' : 'steel') : undefined} spark={on.reduce((a, k) => a + state.ex[k].today, 0)} />
        {on.map((k) => <Metal key={k} e={k} />)}
      </button>
      <header className="home-top"><h1><img src="art/znak.webp" width={480} height={607} alt="" />{state.phase === 'before' ? `Začetek čez ${state.daysToStart} ${daysWord(state.daysToStart)}` : during ? `Dan ${state.day + 1} od ${challenge.days}` : 'Izziv je končan'}</h1><p>Kip <b>{percent.toLocaleString('sl-SI', { minimumFractionDigits: total && total < 1 ? 1 : 0 })} %</b></p></header>
      <section className="deck" aria-label="Današnji cilj">
        <div className={`duo ${one ? 'one' : ''}`} role="group" aria-label="Današnji cilj po vajah">{on.map((k) => { const x = state.ex[k], left = Math.max(0, x.todayTarget - x.today); return <button key={k} className={k} aria-pressed={k === e} onClick={() => onExercise(k)}>
          <span className="duo-name">{NAMES[k]} danes{during && !left && <Icon d={ICONS.check} />}</span>
          <span className="duo-num"><b>{num(x.today)}</b>{during && <i>/ {num(x.todayTarget)}</i>}</span>
          {during ? <Bar kind={k} v={x.todayTarget ? x.today / x.todayTarget : 1} label={`${NAMES[k]}: današnji napredek`} /> : <small>{state.phase === 'before' ? `od ${formatDate(plan.dates[0], {})}` : 'po izzivu'}</small>}</button> })}</div>
        <div className="act"><button className="kind" onClick={() => setSheet('kind')} aria-label={`Različica: ${moveName(e, variant)}. Zamenjaj.`}><Move id={moveId(e, variant)} play={false} /><Icon d="M7 10l5 5 5-5" /></button><button className={`btn primary go ${e}`} onClick={onCount}><Icon d={ICONS.camera} /><span>Štej {NAMES[e].toLowerCase()}<small>{variantLabel(e, variant)}</small></span></button><button className="btn log" onClick={onLog}><Icon d={ICONS.add} />Vpiši</button></div>
        <nav className="quiet" aria-label="Več za danes">
          {during && <button onClick={() => setSheet('plan')}><Icon d={ICONS.split} />Razpored</button>}
          {sets > 0 && <button onClick={() => setSheet('sets')}><Icon d={ICONS.list} />Serije ({sets})</button>}
          {kb ? <a href="#kettlebell"><Icon d={ICONS.kettlebell} />Kettlebell</a> : noPhoto ? <a href="#slike"><Icon d={ICONS.camera} />Slika »pred«</a> : null}
        </nav>
      </section>
      {sheet && <Dialog className="sheet" label={TITLE[sheet]} onClose={() => setSheet(null)}><div className="body"><header><h2>{TITLE[sheet]}</h2><button className="round" aria-label="Zapri" onClick={() => setSheet(null)}><Icon d={ICONS.close} /></button></header>
        {sheet === 'kind' ? <><VariantPicker exercise={e} value={variant} onChange={(v) => void saveConfig({ variant: { ...data.config.variant, [e]: v } })} /><button className={`btn primary ${e}`} onClick={() => setSheet(null)}>Izberi: {moveName(e, variant)}</button></> : sheet === 'plan' ? <Planner /> : sheet === 'balance' ? <Balance /> : <SetList date={now} />}</div></Dialog>}
    </div>
  )
}
function Metal({ e }: { e: Exercise }) {
  const { run } = useStore(), s = run!.state.ex[e], n = useCount(s.done), b = s.balance
  return <span className={`metal ${e}`}><small>{NAMES[e]}</small><em>{num(s.ratio * 100, s.ratio < 0.1 ? 1 : 0)} %</em><b>{num(n)}</b>{b === 0 ? <i>{run!.state.phase === 'during' ? 'po načrtu' : '\u00a0'}</i> : <i className={b < 0 ? 'minus' : 'plus'}>{signed(b)}</i>}</span>
}
