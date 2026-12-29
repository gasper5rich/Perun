import { NAMES, num } from '../domain/labels'
import { active } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { LogBox } from './LogBox'
import { Dialog, Icon, ICONS, Seg } from './parts'

/** Vpis serije z enim dotikom; okno se po vpisu zapre, da se vidi kip. */
export function LogSheet({ exercise: e, onExercise, onClose }: { exercise: Exercise; onExercise: (e: Exercise) => void; onClose: () => void }) {
  const { run, now } = useStore(), { challenge, state } = run!, on = active(challenge), x = state.ex[e], rest = Math.max(0, x.todayTarget - x.today)
  return (
    <Dialog className="sheet log-sheet" label="Vpiši serijo" onClose={onClose}><div className="body">
      <header>{on.length > 1 ? <Seg label="Vaja" value={e} onChange={onExercise} options={on.map((k) => [k, NAMES[k]])} /> : <h2>{NAMES[e]}</h2>}<p className="sheet-num"><b>{num(x.today)}</b>{state.phase === 'during' && ` / ${num(x.todayTarget)}`}</p><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
      <LogBox key={e} exercise={e} date={now} rest={rest} onAdded={onClose} />
    </div></Dialog>
  )
}
