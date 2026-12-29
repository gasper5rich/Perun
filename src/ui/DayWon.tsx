import { useEffect } from 'react'
import { exWord, num } from '../domain/labels'
import { active } from '../domain/plan'
import { useStore } from '../storage/store'
import { LogoMotion } from './Logo'
import { Dialog } from './parts'

/** Nagrada za opravljen dan. Umakne se sama, dotik jo zapre prej. */
export function DayWon() {
  const { won, closeWon, run } = useStore()
  useEffect(() => { if (!won) return; const id = setTimeout(closeWon, 5600); return () => clearTimeout(id) }, [won]) // eslint-disable-line
  if (!won || !run) return null
  const { challenge, plan, state } = run, on = active(challenge), next = state.day + 1, say = (f: (e: (typeof on)[number]) => number) => on.map((e) => `${num(f(e))} ${exWord(e, f(e))}`).join(' in ')
  return (
    <Dialog className="day-won" label="Današnji cilj je dosežen" onClose={closeWon}>
      <button className="day-body" onClick={closeWon}><LogoMotion name="moc" /><strong>Dan {next} je opravljen</strong><span>{say((e) => state.ex[e].today)}</span>{next < challenge.days && <small>Jutri: {say((e) => plan.daily[e][next])}</small>}</button>
    </Dialog>
  )
}
