import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { today } from '../domain/dates'
import { achievementViews, evaluate } from '../domain/engine'
import { computeStats, type Stats } from '../domain/stats'
import type { AchievementView, AppData, DayMark, Goal, Measurement, Settings, Workout } from '../domain/types'
import { emptyData, memoryRepository, openRepository, STORES, type Repository } from './db'
import { mergeBackup } from './transfer'

interface Store {
  data: AppData
  stats: Stats
  achievements: AchievementView[]
  /** ID-ji dosežkov, ki čakajo na praznovanje */
  queue: string[]
  persistent: boolean
  error: string | null
  saveWorkout(w: Workout): Promise<boolean>
  removeWorkout(id: string): Promise<boolean>
  markDay(d: DayMark | null, date: string): Promise<boolean>
  addMeasurement(m: Measurement): Promise<boolean>
  removeMeasurement(id: string): Promise<boolean>
  saveGoal(g: Goal, replaces?: string): Promise<boolean>
  removeGoal(id: string): Promise<boolean>
  saveSettings(s: Settings): Promise<boolean>
  restore(text: string): Promise<boolean>
  celebrate(id: string): void
  dismiss(): void
  clearError(): void
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!

const upsert = <T,>(list: T[], row: T, key: keyof T) => [...list.filter((x) => x[key] !== row[key]), row]

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [queue, setQueue] = useState<string[]>([])
  const [persistent, setPersistent] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [day, setDay] = useState(today())
  const repo = useRef<Repository>(memoryRepository())
  const latest = useRef<AppData>(emptyData())
  const chain = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    let off = false
    const boot = async () => {
      try {
        repo.current = await openRepository()
        latest.current = await repo.current.load()
      } catch {
        repo.current = memoryRepository()
        if (!off) setPersistent(false)
      }
      if (!off) setData(latest.current)
    }
    void boot()
    // drug zavihek ali nov dan: ob vrnitvi preberi sveže stanje
    const back = () => {
      if (document.visibilityState !== 'visible') return
      setDay(today())
      chain.current = chain.current.then(async () => {
        try { const d = await repo.current.load(); if (d.workouts.length || d.unlocks.length || d.days.length) { latest.current = d; setData(d) } } catch { /* ostane zadnje znano stanje */ }
      })
    }
    document.addEventListener('visibilitychange', back)
    return () => { off = true; document.removeEventListener('visibilitychange', back) }
  }, [])

  /** Edina pot za spremembe: shrani, nato engine enkrat preveri nove dosežke. */
  const commit = useCallback((change: (d: AppData) => AppData, write: (r: Repository, next: AppData) => Promise<void>) => {
    const run = async () => {
      const next = change(latest.current)
      const { milestones, unlocks } = evaluate(next)
      try {
        await write(repo.current, next)
        await repo.current.put('milestones', milestones)
        await repo.current.put('unlocks', unlocks)
      } catch {
        setError('Shranjevanje ni uspelo. Preveri prostor v napravi in poskusi znova.')
        return false
      }
      latest.current = { ...next, milestones: [...next.milestones, ...milestones], unlocks: [...next.unlocks, ...unlocks] }
      setData(latest.current)
      if (unlocks.length) setQueue((q) => [...q, ...unlocks.map((u) => u.achievementId)])
      void navigator.storage?.persist?.().catch(() => {})
      return true
    }
    const p = chain.current.then(run, run)
    chain.current = p
    return p
  }, [])

  const value = useMemo<Store | null>(() => {
    if (!data) return null
    const stats = computeStats(data, day)
    return {
      data, stats, queue, persistent, error, achievements: achievementViews(stats, data.unlocks),
      saveWorkout: (w) => commit((d) => ({ ...d, workouts: upsert(d.workouts, w, 'id') }), (r) => r.put('workouts', [w])),
      removeWorkout: (id) => commit((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }), (r) => r.remove('workouts', id)),
      markDay: (m, date) => commit((d) => ({ ...d, days: m ? upsert(d.days, m, 'date') : d.days.filter((x) => x.date !== date) }), (r) => (m ? r.put('days', [m]) : r.remove('days', date))),
      addMeasurement: (m) => commit((d) => ({ ...d, measurements: upsert(d.measurements, m, 'id') }), (r) => r.put('measurements', [m])),
      removeMeasurement: (id) => commit((d) => ({ ...d, measurements: d.measurements.filter((x) => x.id !== id) }), (r) => r.remove('measurements', id)),
      saveGoal: (g, old) => commit((d) => ({ ...d, goals: [...d.goals.filter((x) => x.id !== old), g] }), async (r) => { await r.put('goals', [g]); if (old) await r.remove('goals', old) }),
      removeGoal: (id) => commit((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }), (r) => r.remove('goals', id)),
      saveSettings: (s) => commit((d) => ({ ...d, settings: s }), (r) => r.saveSettings(s)),
      restore: (text) => { let m: AppData; try { m = mergeBackup(latest.current, text) } catch { setError('Besedilo ni veljavna varnostna kopija PERUN.'); return Promise.resolve(false) }
        return commit(() => m, async (r, n) => { for (const s of STORES) await r.put(s, n[s] as never[]); await r.saveSettings(n.settings) }) },
      celebrate: (id) => setQueue((q) => [...q, id]),
      dismiss: () => setQueue((q) => q.slice(1)),
      clearError: () => setError(null),
    }
  }, [data, day, queue, persistent, error, commit])
  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : <>{fallback}</>
}
