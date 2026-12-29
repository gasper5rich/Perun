import { useStore } from '../storage/store'
import { Seg } from '../ui/parts'
import { go } from '../ui/route'
import { Charts } from './Charts'
import { Photos } from './Photos'

export function Progress({ view }: { view: 'grafi' | 'slike' }) {
  const { run } = useStore()
  return run && <><header className="page-top"><h1>Napredek</h1><Seg label="Pogled" value={view} onChange={(v) => go(v)} options={[['grafi', 'Grafi'], ['slike', 'Slike']]} /></header>{view === 'slike' ? <Photos /> : <Charts />}</>
}
