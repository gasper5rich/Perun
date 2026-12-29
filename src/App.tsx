import { useEffect, useState } from 'react'
import { exWord, NAMES, num } from './domain/labels'
import { active } from './domain/plan'
import type { Exercise } from './domain/types'
import { Calendar } from './screens/Calendar'
import { Charts } from './screens/Charts'
import { Dashboard } from './screens/Dashboard'
import { Kettlebell } from './screens/Kettlebell'
import { useStore } from './storage/store'
import { ChallengeForm } from './ui/ChallengeForm'
import { CounterDialog } from './ui/CounterDialog'
import { Party } from './ui/Party'
import { Icon, ICONS } from './ui/parts'
import { useRoute, useScrollMemory } from './ui/route'
import { SettingsDialog } from './ui/SettingsDialog'

const TABS = [['danes', 'Danes', ICONS.today], ['koledar', 'Koledar', ICONS.calendar], ['kettlebell', 'Kettlebell', ICONS.kettlebell], ['grafi', 'Grafi', ICONS.charts]] as const
export function App() {
  const route = useRoute(), { data, now, run, error, clearError, persistent, addSets, removeSets, undo, closeUndo, party, saveConfig } = useStore()
  const [counter, setCounter] = useState<{ exercise?: Exercise } | null>(null), [settings, setSettings] = useState(false)
  useScrollMemory(route)
  useEffect(() => { if (!undo) return; const id = setTimeout(closeUndo, 6000); return () => clearTimeout(id) }, [undo]) // eslint-disable-line
  if (!run) return (
    <main className="setup-page"><header className="top"><img src="art/1.webp" alt="" /><p className="wordmark">PERUN</p><h1>Nastavi izziv</h1><p>Izberi skupno število ponovitev in čas. Dnevne cilje izračuna aplikacija.</p></header>
      <ChallengeForm value={null} button="Začni izziv" onSave={async (challenge) => { if (await saveConfig({ challenge })) scrollTo(0, 0) }} /></main>
  )
  const tab = TABS.some((t) => t[0] === route) ? route : 'danes', on = active(run.challenge)
  const link = ([id, label, icon]: (typeof TABS)[number]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><Icon d={icon} /><span>{label}</span></a>
  return (
    <>
      <nav className="tabs" aria-label="Glavna navigacija">{TABS.slice(0, 2).map(link)}<button className="log-btn" onClick={() => setCounter({ exercise: on.length === 1 ? on[0] : undefined })} aria-label="Samodejno štetje"><Icon d={ICONS.camera} /></button>{TABS.slice(2).map(link)}</nav>
      <main key={tab}>
        {!persistent && <p className="notice" role="alert">Ta brskalnik ne dovoli shranjevanja, zato bo napredek izginil, ko stran zapreš.</p>}
        {tab === 'koledar' ? <Calendar /> : tab === 'kettlebell' ? <Kettlebell /> : tab === 'grafi' ? <Charts /> : <Dashboard onCount={(exercise) => setCounter({ exercise })} onSettings={() => setSettings(true)} />}
      </main>
      {error ? <div className="toast bad" role="alert"><span>{error}</span><button className="link" onClick={clearError}>V redu</button></div>
        : undo && !party && <div className="toast" role="status"><span>{undo.text}</span><button className="link" onClick={() => void removeSets(undo.ids)}>Razveljavi</button></div>}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
      {counter && <CounterDialog exercise={counter.exercise} onClose={() => setCounter(null)} onDone={(exercise, sets) => { const n = sets.reduce((a, b) => a + b, 0); void addSets(sets.map((reps) => ({ date: now, exercise, reps, variant: data.config.variant[exercise], note: '', auto: true })), `${NAMES[exercise]}: +${num(n)} ${exWord(exercise, n)}`.replace(/^.*: /, '')); setCounter(null) }} />}
      {!counter && !settings && <Party />}
    </>
  )
}
