import { useState } from 'react'
import type { Countable } from './counting/methods'
import type { Workout } from './domain/types'
import { Achievements } from './screens/Achievements'
import { EntityPage } from './screens/EntityPage'
import { Goals } from './screens/Goals'
import { Library, Signa } from './screens/Library'
import { Today } from './screens/Today'
import { useStore } from './storage/store'
import { Icon, ICONS } from './ui/parts'
import { CounterDialog } from './ui/CounterDialog'
import { useRoute, useScrollMemory } from './ui/route'
import { UnlockDialog } from './ui/UnlockDialog'
import { WorkoutDialog } from './ui/WorkoutDialog'

const TABS = [['danes', 'Danes', ICONS.today], ['dosezki', 'Dosežki', ICONS.awards], ['knjiznica', 'Knjižnica', ICONS.library], ['cilji', 'Cilji', ICONS.goals]] as const
export function App() {
  const route = useRoute(), { error, clearError, persistent } = useStore()
  const [log, setLog] = useState<{ edit?: Workout; counted?: { exercise: Countable; sets: number[] } } | null>(null)
  const [counter, setCounter] = useState(false)
  useScrollMemory(route)
  const tab = route.startsWith('codex-') || route === 'signa' ? 'knjiznica' : TABS.some((t) => t[0] === route) ? route : 'danes'
  const link = ([id, label, icon]: (typeof TABS)[number]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><Icon d={icon} /><span>{label}</span></a>
  return (
    <>
      <nav className="tabs" aria-label="Glavna navigacija">
        <a className="brand" href="#danes">PERUN</a>
        {TABS.slice(0, 2).map(link)}
        <button className="log-btn" onClick={() => setLog({})} aria-label="Zabeleži trening"><Icon d={ICONS.add} /></button>
        {TABS.slice(2).map(link)}
      </nav>
      <main key={route}>
        {!persistent && <p className="notice" role="alert">Ta brskalnik ne dovoli shranjevanja, zato bo napredek izginil, ko stran zapreš. Odpri PERUN v običajnem oknu.</p>}
        {route === 'dosezki' ? <Achievements /> : route === 'knjiznica' ? <Library /> : route === 'signa' ? <Signa /> : route === 'cilji' ? <Goals />
          : route.startsWith('codex-') ? <EntityPage id={route.slice(6)} missing={<Library />} /> : <Today onLog={() => setLog({})} onCount={() => setCounter(true)} onEdit={(edit) => setLog({ edit })} />}
      </main>
      {error && <div className="toast" role="alert"><span>{error}</span><button className="link" onClick={clearError}>V redu</button></div>}
      {log && <WorkoutDialog edit={log.edit} counted={log.counted} onClose={() => setLog(null)} />}
      {counter && <CounterDialog onClose={() => setCounter(false)} onDone={(exercise, sets) => { setCounter(false); setLog({ counted: { exercise, sets } }) }} />}
      {!log && !counter && <UnlockDialog />}
    </>
  )
}
