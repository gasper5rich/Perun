import { useState } from 'react'
import { NAMES, num } from '../domain/labels'
import { active } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { LogBox } from './LogBox'
import { Bar, Dialog, Icon, ICONS, Seg } from './parts'

let lastPick: Exercise = 'pushups'
/** Hitro beleženje z vsakega zaslona. */
export function LogSheet({ onClose, onCount }: { onClose: () => void; onCount: (e: Exercise) => void }) {
  const { run, now, undo, removeSets } = useStore(), { challenge, state } = run!, on = active(challenge), [pick, setPick] = useState<Exercise>(lastPick), e = on.includes(pick) ? pick : on[0], x = state.ex[e]
  return (
    <Dialog className="sheet log-sheet" label="Zabeleži serijo" onClose={onClose}><div className="body">
      <header>{on.length > 1 ? <Seg label="Vaja" value={e} onChange={(k) => { lastPick = k; setPick(k) }} options={on.map((k) => [k, NAMES[k]])} /> : <h2>{NAMES[e]}</h2>}<span className="grow" /><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
      <p className="goal-line"><b>{num(x.today)}</b>{state.phase === 'during' ? <> / {num(x.todayTarget)}<span>{x.todayTarget > x.today ? `še ${num(x.todayTarget - x.today)}` : 'opravljeno'}</span></> : <span>danes</span>}</p>
      {state.phase === 'during' && <Bar kind={e} v={x.todayTarget ? x.today / x.todayTarget : 1} label="Današnji napredek" />}
      <LogBox key={e} exercise={e} date={now} onCount={() => onCount(e)} />
      {undo && <div className="undo-row" role="status"><span>{undo.text}</span><button className="link" onClick={() => void removeSets(undo.ids)}>Razveljavi</button></div>}
    </div></Dialog>
  )
}
