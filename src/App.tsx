import { useEffect, useState } from 'react'
import { exWord, NAMES, num } from './domain/labels'
import type { Exercise } from './domain/types'
import { Calendar } from './screens/Calendar'
import { Dashboard } from './screens/Dashboard'
import { Kettlebell } from './screens/Kettlebell'
import { Progress } from './screens/Progress'
import { useStore } from './storage/store'
import { ChallengeForm } from './ui/ChallengeForm'
import { CounterDialog } from './ui/CounterDialog'
import { LogSheet } from './ui/LogSheet'
import { Party } from './ui/Party'
import { Icon, ICONS } from './ui/parts'
import { useRoute, useScrollMemory } from './ui/route'
import { SettingsDialog } from './ui/SettingsDialog'
import { Statue } from './ui/Statue'

const TABS = [['danes', 'Danes', ICONS.today], ['koledar', 'Koledar', ICONS.calendar], ['kettlebell', 'Kettlebell', ICONS.kettlebell], ['napredek', 'Napredek', ICONS.charts]] as const
export function App() {
  const route = useRoute(), { data, now, run, error, clearError, persistent, addSets, removeSets, undo, closeUndo, party, saveConfig } = useStore()
  const [counter, setCounter] = useState<{ exercise?: Exercise } | null>(null), [settings, setSettings] = useState(false), [log, setLog] = useState(false)
  useScrollMemory(route)
  useEffect(() => { if (!undo) return; const id = setTimeout(closeUndo, 6000); return () => clearTimeout(id) }, [undo]) // eslint-disable-line
  if (!run) return (
    <main className="setup-page"><header className="hero"><Statue left={0.62} right={0.46} /><div className="hero-foot"><h1>Postavi svoj kip</h1><p>Vsaka skleca in vsak počep ga prekrijeta z novo kovino.</p></div></header>
      <ChallengeForm value={null} button="Začni izziv Perun" onSave={async (challenge) => { if (await saveConfig({ challenge })) scrollTo(0, 0) }} /></main>
  )
  const view = route === 'slike' || route === 'grafi' || route === 'napredek', tab = view ? 'napredek' : TABS.some((t) => t[0] === route) ? route : 'danes'
  const link = ([id, label, icon]: (typeof TABS)[number]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><Icon d={icon} /><span>{label}</span></a>
  return (
    <>
      <nav className="tabs" aria-label="Glavna navigacija">{TABS.slice(0, 2).map(link)}<button className="log-btn" onClick={() => setLog(true)} aria-label="Zabeleži serijo"><Icon d={ICONS.add} /></button>{TABS.slice(2).map(link)}</nav>
      <main key={tab}>
        {!persistent && <p className="notice" role="alert">Ta brskalnik ne dovoli shranjevanja, zato bo napredek izginil, ko stran zapreš.</p>}
        {tab === 'koledar' ? <Calendar onSettings={() => setSettings(true)} /> : tab === 'kettlebell' ? <Kettlebell /> : tab === 'napredek' ? <Progress view={route === 'slike' ? 'slike' : 'grafi'} /> : <Dashboard onCount={(exercise) => setCounter({ exercise })} onSettings={() => setSettings(true)} />}
      </main>
      {error ? <div className="toast bad" role="alert"><span>{error}</span><button className="link" onClick={clearError}>V redu</button></div>
        : undo && !party && !log && <div className="toast" role="status"><span>{undo.text}</span><button className="link" onClick={() => void removeSets(undo.ids)}>Razveljavi</button></div>}
      {log && <LogSheet onClose={() => setLog(false)} onCount={(exercise) => { setLog(false); setCounter({ exercise }) }} />}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
      {counter && <CounterDialog exercise={counter.exercise} onClose={() => setCounter(null)} onDone={(exercise, sets) => { const n = sets.reduce((a, b) => a + b, 0); void addSets(sets.map((reps) => ({ date: now, exercise, reps, variant: data.config.variant[exercise], note: '', auto: true })), `${NAMES[exercise]}: +${num(n)} ${exWord(exercise, n)}`.replace(/^.*: /, '')); setCounter(null) }} />}
      {!counter && !settings && !log && <Party />}
    </>
  )
}
