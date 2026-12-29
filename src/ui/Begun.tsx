import { useEffect } from 'react'
import { formatDate } from '../domain/dates'
import { exWord, num } from '../domain/labels'
import { active } from '../domain/plan'
import { useStore } from '../storage/store'
import { LogoMotion } from './Logo'
import { Dialog } from './parts'

/** Začetek izziva: Perun se obrne proti tebi. Umakne se sam, dotik ga zapre prej. */
export function Begun({ onClose }: { onClose: () => void }) {
  const { run } = useStore()
  useEffect(() => { const id = setTimeout(onClose, 4600); return () => clearTimeout(id) }, []) // eslint-disable-line
  if (!run) return null
  const { challenge, plan, state } = run, at = Math.min(Math.max(0, state.day), challenge.days - 1), first = active(challenge).map((e) => `${num(plan.daily[e][at])} ${exWord(e, plan.daily[e][at])}`).join(' in ')
  return (
    <Dialog className="day-won begun" label="Izziv je pripravljen" onClose={onClose}>
      <button className="day-body" onClick={onClose}><LogoMotion name="pogled" /><strong>{state.phase === 'before' ? 'Izziv je pripravljen' : 'Izziv se začne'}</strong><span>{state.phase === 'before' ? `Začneš ${formatDate(challenge.start)}` : `Danes: ${first}`}</span>{state.phase === 'before' && <small>Prvi dan: {first}</small>}</button>
    </Dialog>
  )
}
