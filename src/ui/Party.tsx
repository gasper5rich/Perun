import { exWord, num } from '../domain/labels'
import { useStore } from '../storage/store'
import { Dialog } from './parts'

export function Party() {
  const { party, closeParty, run } = useStore()
  if (!party || !run) return null
  const n = Math.round((run.challenge.goals[party.exercise] * party.step) / 10), last = party.step === 10
  return (
    <Dialog className="party" label={`Dosežen mejnik: ${party.step * 10} odstotkov`} onClose={closeParty}>
      <img src={`art/${party.step}.webp`} alt="" />
      <div className="party-body"><p className="party-num">{num(n)}</p><p className="party-what">{exWord(party.exercise, n)}, {last ? 'cilj dosežen' : `${party.step * 10} % poti`}</p><button className="btn primary" onClick={closeParty}>{last ? 'Konec izziva' : 'Naprej'}</button></div>
    </Dialog>
  )
}
