import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { today } from '../domain/dates'
import { buildPlan, computeState, dayDone, newMarks, totalsByDate, type Plan, type State, type Totals } from '../domain/plan'
import type { AppData, Challenge, Config, DayNote, Exercise, KbSession, SetEntry } from '../domain/types'
import { tap } from '../ui/net'
import { emptyData, memoryRepository, openRepository, STORES, type Repository } from './db'
import { mergeBackup } from './transfer'

export interface Celebration { exercise: Exercise; step: number }
interface Store {
  data: AppData
  now: string
  totals: Totals
  /** null, dokler izziv ni nastavljen */
  run: { challenge: Challenge; plan: Plan; state: State } | null
  persistent: boolean
  error: string | null
  undo: { ids: string[]; text: string } | null
  party: Celebration | null
  /** ravnokar dosežen dnevni cilj */
  won: boolean
  closeWon(): void
  addSets(rows: Omit<SetEntry, 'id' | 'createdAt'>[], text?: string): Promise<boolean>
  updateSet(s: SetEntry): Promise<boolean>
  removeSets(ids: string[]): Promise<boolean>
  saveNote(n: DayNote): Promise<boolean>
  saveKb(s: KbSession): Promise<boolean>
  removeKb(date: string): Promise<boolean>
  toggleMark(id: string): Promise<boolean>
  saveConfig(c: Partial<Config>): Promise<boolean>
  restore(text: string): Promise<boolean>
  closeUndo(): void
  closeParty(): void
  clearError(): void
}
const Ctx = createContext<Store | null>(null)
export const useStore = () => useContext(Ctx)!
export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
const upsert = <T,>(list: T[], row: T, key: keyof T) => { const i = list.findIndex((x) => x[key] === row[key]); return i < 0 ? [...list, row] : list.map((x, k) => (k === i ? row : x)) }

/** Nagrada za dan se pokaže enkrat, tudi če serijo razveljaviš in vpišeš znova. */
const firstToday = () => { try { if (localStorage.getItem('perun-dan') === today()) return false; localStorage.setItem('perun-dan', today()) } catch { /* ni shrambe */ } return true }
export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [now, setNow] = useState(today())
  const [persistent, setPersistent] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [undo, setUndo] = useState<Store['undo']>(null)
  const [party, setParty] = useState<Celebration | null>(null)
  const [won, setWon] = useState(false)
  const repo = useRef<Repository>(memoryRepository()), latest = useRef<AppData>(emptyData()), chain = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    let off = false
    void (async () => {
      try { repo.current = await openRepository(); latest.current = await repo.current.load() } catch { repo.current = memoryRepository(); if (!off) setPersistent(false) }
      if (!off) setData(latest.current)
    })()
    // nov dan tudi, če aplikacija ostane odprta čez polnoč
    const tick = () => setNow(today()), id = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => { off = true; clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [])

  const commit = useCallback((change: (d: AppData) => AppData, write: (r: Repository, next: AppData) => Promise<void>, cheer = true) => {
    const run = async () => {
      let next = change(latest.current)
      const c = next.config.challenge
      const fresh = c ? newMarks(next, computeState(c, buildPlan(c), totalsByDate(next.sets), today())) : []
      try { await write(repo.current, next); await repo.current.put('marks', fresh.map(({ id }) => ({ id }))) }
      catch { setError('Shranjevanje ni uspelo. Preveri prostor v napravi in poskusi znova.'); return false }
      next = { ...next, marks: [...next.marks, ...fresh.map(({ id }) => ({ id }))] }
      latest.current = next; setData(next); setNow(today())
      if (fresh.length && cheer) { setParty(fresh[fresh.length - 1]); tap([30, 60, 30]) }
      void navigator.storage?.persist?.().catch(() => {})
      return true
    }
    const p = chain.current.then(run, run); chain.current = p
    return p
  }, [])

  const value = useMemo<Store | null>(() => {
    if (!data) return null
    const totals = totalsByDate(data.sets), c = data.config.challenge, plan = c && buildPlan(c)
    return {
      data, now, totals, persistent, error, undo, party, won,
      run: c && plan ? { challenge: c, plan, state: computeState(c, plan, totals, now, data.config.catchUp) } : null,
      addSets: async (rows, text) => {
        const stamp = Date.now(), full = rows.filter((r) => r.reps > 0).map((r, i): SetEntry => ({ ...r, id: newId(), createdAt: new Date(stamp + i).toISOString() }))
        if (!full.length) return false
        const reached = () => { const d = latest.current, c = d.config.challenge; return !!c && dayDone(c, computeState(c, buildPlan(c), totalsByDate(d.sets), today(), d.config.catchUp)) }
        await chain.current; const before = reached()
        const ok = await commit((d) => ({ ...d, sets: [...d.sets, ...full] }), (r) => r.put('sets', full))
        if (ok && !before && reached() && firstToday()) { setWon(true); tap([40, 60, 90]) } else if (ok) tap()
        if (ok) setUndo({ ids: full.map((s) => s.id), text: text ?? 'Zabeleženo' })
        return ok
      },
      updateSet: (s) => commit((d) => ({ ...d, sets: upsert(d.sets, s, 'id') }), (r) => r.put('sets', [s])),
      removeSets: (ids) => { setUndo(null); return commit((d) => ({ ...d, sets: d.sets.filter((s) => !ids.includes(s.id)) }), (r) => r.remove('sets', ids)) },
      saveNote: (n) => commit((d) => ({ ...d, notes: n.text ? upsert(d.notes, n, 'date') : d.notes.filter((x) => x.date !== n.date) }), (r) => (n.text ? r.put('notes', [n]) : r.remove('notes', [n.date]))),
      saveKb: (s) => commit((d) => ({ ...d, kettlebell: upsert(d.kettlebell, s, 'date') }), (r) => r.put('kettlebell', [s])),
      removeKb: (date) => commit((d) => ({ ...d, kettlebell: d.kettlebell.filter((k) => k.date !== date) }), (r) => r.remove('kettlebell', [date])),
      toggleMark: (id) => { const on = latest.current.marks.some((m) => m.id === id); return commit((d) => ({ ...d, marks: on ? d.marks.filter((m) => m.id !== id) : [...d.marks, { id }] }), (r) => (on ? r.remove('marks', [id]) : r.put('marks', [{ id }]))) },
      saveConfig: (c) => commit((d) => ({ ...d, config: { ...d.config, ...c } }), (r, n) => r.saveConfig(n.config), false),
      restore: (text) => { let m: AppData; try { m = mergeBackup(latest.current, text) } catch { setError('Besedilo ni veljavna varnostna kopija PERUN.'); return Promise.resolve(false) }
        return commit(() => m, async (r, n) => { for (const s of STORES) await r.put(s, n[s] as never[]); await r.saveConfig(n.config) }, false) },
      closeWon: () => setWon(false), closeUndo: () => setUndo(null), closeParty: () => setParty(null), clearError: () => setError(null),
    }
  }, [data, now, persistent, error, undo, party, won, commit])
  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : <>{fallback}</>
}
