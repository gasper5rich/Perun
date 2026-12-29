import { useEffect, useState } from 'react'
import { exWord, num } from './domain/labels'
import { active } from './domain/plan'
import type { Exercise } from './domain/types'
import { Calendar } from './screens/Calendar'
import { ChallengePage } from './screens/Challenge'
import { Kettlebell } from './screens/Kettlebell'
import { Progress } from './screens/Progress'
import { Today } from './screens/Today'
import { useStore } from './storage/store'
import { ChallengeForm } from './ui/ChallengeForm'
import { beeper, CounterDialog } from './ui/CounterDialog'
import { Begun } from './ui/Begun'
import { DayWon } from './ui/DayWon'
import { LogoMotion } from './ui/Logo'
import { LogSheet } from './ui/LogSheet'
import { Party } from './ui/Party'
import { Icon, ICONS } from './ui/parts'
import { tap, useOnline } from './ui/net'
import { go, useRoute, useScrollMemory } from './ui/route'
import { useReminderSync } from './ui/Reminders'
import { SettingsDialog } from './ui/SettingsDialog'

const TABS = [['danes', 'Danes', ICONS.today], ['koledar', 'Koledar', ICONS.calendar], ['kettlebell', 'Kettlebell', ICONS.kettlebell], ['napredek', 'Napredek', ICONS.charts], ['izziv', 'Izziv', ICONS.statue]] as const
const recall = (): Exercise => { try { return localStorage.getItem('perun-vaja') === 'squats' ? 'squats' : 'pushups' } catch { return 'pushups' } }
export function App() {
  const route = useRoute(), { now, run, error, clearError, persistent, addSets, removeSets, undo, closeUndo, party, won, saveConfig } = useStore()
  const [counter, setCounter] = useState<Exercise | null>(null), [settings, setSettings] = useState(false), [log, setLog] = useState(false), [begun, setBegun] = useState(false), [pick, setPick] = useState<Exercise>(recall), online = useOnline()
  useScrollMemory(route); useReminderSync()
  useEffect(() => { if (!undo) return; const id = setTimeout(closeUndo, 6000); return () => clearTimeout(id) }, [undo]) // eslint-disable-line
  const on = run ? active(run.challenge) : [], exercise = on.includes(pick) ? pick : on[0]
  const choose = (e: Exercise) => { setPick(e); try { localStorage.setItem('perun-vaja', e) } catch { /* ni shrambe */ } }
  // bližnjici z ikone na začetnem zaslonu
  useEffect(() => { if (!run || (route !== 'stej' && route !== 'vpisi')) return; if (route === 'stej') setCounter(exercise); else setLog(true); go('danes') }, [route, !run]) // eslint-disable-line
  if (!run) return (
    <main className="setup-page"><header className="welcome"><LogoMotion name="zagon" /><h1>Postavi svoj kip</h1><p>Sklece ga prekrijejo s turkizno, počepi s peščeno barvo.</p></header>
      <ChallengeForm value={null} button="Začni izziv Perun" onSave={async (challenge) => { if (await saveConfig({ challenge })) { scrollTo(0, 0); tap([30, 60, 90]); setBegun(true) } }} /></main>
  )
  const view = route === 'slike' || route === 'grafi' || route === 'napredek', tab = view ? 'napredek' : TABS.some((t) => t[0] === route) ? route : 'danes'
  const link = ([id, label, icon]: (typeof TABS)[number]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}><Icon d={icon} /><span>{label}</span></a>
  return (
    <>
      <nav className="tabs" aria-label="Glavna navigacija">{TABS.map(link)}</nav>
      {!online && <p className="net" role="status"><i />Brez povezave</p>}
      <main key={tab}>
        {!persistent && <p className="notice" role="alert">Ta brskalnik ne dovoli shranjevanja, zato bo napredek izginil, ko stran zapreš.</p>}
        {tab === 'koledar' ? <Calendar onSettings={() => setSettings(true)} /> : tab === 'kettlebell' ? <Kettlebell /> : tab === 'napredek' ? <Progress view={route === 'slike' ? 'slike' : 'grafi'} /> : tab === 'izziv' ? <ChallengePage onEdit={() => setSettings(true)} /> : <Today exercise={exercise} onExercise={choose} onCount={() => { beeper.unlock(); setCounter(exercise) }} onLog={() => setLog(true)} />}
      </main>
      {error ? <div className="toast bad" role="alert"><span>{error}</span><button className="link" onClick={clearError}>V redu</button></div>
        : undo && !party && !won && !log && <div className="toast" role="status"><span>{undo.text}</span><button className="link" onClick={() => void removeSets(undo.ids)}>Razveljavi</button></div>}
      {begun && <Begun onClose={() => setBegun(false)} />}
      {log && <LogSheet exercise={exercise} onExercise={choose} onClose={() => setLog(false)} />}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
      {counter && <CounterDialog exercise={counter} onClose={() => setCounter(null)} onDone={(exercise, sets) => { const n = sets.reduce((a, b) => a + b.n, 0); void addSets(sets.map((s) => ({ date: now, exercise, reps: s.n, variant: s.variant, note: '', auto: true })), `+${num(n)} ${exWord(exercise, n)}`); setCounter(null); go('danes') }} />}
      {!counter && !settings && !log && !begun && (party ? <Party /> : <DayWon />)}
    </>
  )
}
