import { useEffect } from 'react'
import { exWord, num } from '../domain/labels'
import { active } from '../domain/plan'
import { useStore } from '../storage/store'
import { LogoMotion } from './Logo'
import { Dialog } from './parts'
import { Statue, useCount } from './Statue'

export function Party() {
  const { party, run } = useStore()
  return party && run ? <Scene key={party.exercise + party.step} /> : null
}
function Scene() {
  const { party, closeParty, run } = useStore(), { step, exercise } = party!, goal = run!.challenge.goals[exercise], n = useCount(Math.round((goal * step) / 10)), last = step === 10
  // kratek poudarek, ki se umakne sam; končni cilj ostane, dokler ga ne potrdiš
  useEffect(() => { if (last) return; const id = setTimeout(closeParty, 3400); return () => clearTimeout(id) }, []) // eslint-disable-line
  const s = run!.state.ex, now = { left: s.pushups.ratio, right: s.squats.ratio }, from = { ...now, [exercise === 'pushups' ? 'left' : 'right']: Math.max(0, (step - 1) / 10) }
  return (
    <Dialog className={`party ${exercise} ${last ? 'final' : ''}`} label={`Dosežen mejnik: ${step * 10} odstotkov`} onClose={closeParty}>
      <div className="party-stage" onClick={closeParty}><Statue {...now} from={from} word={false} spark={1} /></div>
      <div className="party-body">{last && <LogoMotion name="pogled" />}<p className="party-num">{num(n)}</p><p className="party-what">{exWord(exercise, Math.round((goal * step) / 10))}, {last ? 'cilj dosežen' : `${step * 10} % poti`}</p>{last && <button className="btn primary" onClick={closeParty}>{Math.min(...active(run!.challenge).map((k) => run!.state.ex[k].ratio)) >= 1 ? 'Kip je končan' : 'Naprej'}</button>}</div>
    </Dialog>
  )
}
