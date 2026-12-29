import { exWord, num } from '../domain/labels'
import { useStore } from '../storage/store'
import { Dialog } from './parts'
import { Statue, useCount } from './Statue'

export function Party() {
  const { party, run } = useStore()
  return party && run ? <Scene key={party.exercise + party.step} /> : null
}
function Scene() {
  const { party, closeParty, run } = useStore(), { step, exercise } = party!, goal = run!.challenge.goals[exercise], n = useCount(Math.round((goal * step) / 10)), last = step === 10
  const s = run!.state.ex, now = { left: s.pushups.ratio, right: s.squats.ratio }, from = { ...now, [exercise === 'pushups' ? 'left' : 'right']: Math.max(0, (step - 1) / 10) }
  return (
    <Dialog className={`party ${exercise}`} label={`Dosežen mejnik: ${step * 10} odstotkov`} onClose={closeParty}>
      <Statue {...now} from={from} word={false} />
      <div className="party-body"><p className="party-num">{num(n)}</p><p className="party-what">{exWord(exercise, Math.round((goal * step) / 10))}, {last ? 'cilj dosežen' : `${step * 10} % poti`}</p><button className="btn primary" onClick={closeParty}>{last ? 'Kip je končan' : 'Naprej'}</button></div>
    </Dialog>
  )
}
