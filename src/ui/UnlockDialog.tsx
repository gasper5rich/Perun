import { entityById } from '../data/entities'
import { useStore } from '../storage/store'
import { Dialog, Logo, RarityMark } from './parts'
import { go } from './route'

export function UnlockDialog() {
  const { queue, achievements, dismiss } = useStore()
  const a = achievements.find((x) => x.id === queue[0])
  if (!a) return null
  const e = entityById.get(a.entityId)!
  const leave = (r: string) => { dismiss(); go(r) }
  return (
    <Dialog key={a.id + queue.length} className={`unlock ${a.rarity}`} label={`Dosežek odklenjen: ${a.name}`} onClose={dismiss}>
      <img className="unlock-art" src={e.illustrationAsset} alt="" />
      <div className="unlock-body">
        <Logo e={e} className="stamp" />
        <p className="unlock-kicker">Dosežek odklenjen</p>
        <h2>{a.name}</h2>
        <p className="unlock-msg">{a.message}</p>
        <RarityMark r={a.rarity} />
        <button className="btn primary" onClick={() => leave('dosezki')}>Poglej v zbirki</button>
        <button className="btn" onClick={() => leave(`codex-${e.id}`)}>Zgodovina: {e.name}</button>
        <button className="link" onClick={dismiss}>{queue.length > 1 ? `Naslednji dosežek (še ${queue.length - 1})` : 'Zapri'}</button>
      </div>
    </Dialog>
  )
}
