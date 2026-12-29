import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb'
import type { AppData, Config, DayNote, KbSession, Mark, SetEntry } from '../domain/types'

/**
 * IndexedDB, ločena shramba na vrsto zapisa.
 * MIGRACIJE: dodaj nov korak na konec seznama; starih nikoli ne spreminjaj.
 */
export const DB_NAME = 'perun'
type Upgrade = IDBPTransaction<unknown, string[], 'versionchange'>
const MIGRATIONS: ((db: IDBPDatabase, tx: Upgrade) => void | Promise<void>)[] = [
  (db) => {
    db.createObjectStore('workouts', { keyPath: 'id' }); db.createObjectStore('days', { keyPath: 'date' })
    db.createObjectStore('measurements', { keyPath: 'id' }); db.createObjectStore('goals', { keyPath: 'id' }); db.createObjectStore('settings')
  },
  (db) => { db.createObjectStore('milestones', { keyPath: 'id' }); db.createObjectStore('unlocks', { keyPath: 'achievementId' }) },
  () => {},
  // v4: aplikacija izziva. Sklece in počepi iz starih treningov postanejo serije; stare shrambe ostanejo nedotaknjene.
  async (db, tx) => {
    db.createObjectStore('sets', { keyPath: 'id' }); db.createObjectStore('notes', { keyPath: 'date' })
    db.createObjectStore('kettlebell', { keyPath: 'date' }); db.createObjectStore('marks', { keyPath: 'id' })
    const to = tx.objectStore('sets')
    for (const s of fromWorkouts(await tx.objectStore('workouts').getAll())) await to.put(s)
  },
  // v5: slike pred, med in po izzivu
  (db) => { db.createObjectStore('photos', { keyPath: 'id' }) },
]
export const DB_VERSION = MIGRATIONS.length

interface OldWorkout { id: string; date: string; createdAt?: string; note?: string; source?: string; entries?: { exercise: string; sets: number[] }[] }
export function fromWorkouts(list: unknown[]): SetEntry[] {
  return (list as OldWorkout[]).filter((w) => w?.id && w.date && w.source !== 'simulated').flatMap((w) =>
    (Array.isArray(w.entries) ? w.entries : []).filter((e) => e.exercise === 'pushups' || e.exercise === 'squats').flatMap((e) =>
      e.sets.map((reps, i): SetEntry => ({ id: `${w.id}-${e.exercise}-${i}`, date: w.date, createdAt: w.createdAt || `${w.date}T12:00:00`, exercise: e.exercise as SetEntry['exercise'], reps, variant: 'classic', note: w.note ?? '', auto: false }))).filter((s) => s.reps > 0))
}
export const DEFAULT_CONFIG: Config = { challenge: null, catchUp: null, split: { mode: 'blocks', count: 10, from: 8, to: 19 }, variant: { pushups: 'classic', squats: 'classic' }, kbDays: [0, 2, 4] }
export const normalizeConfig = (c: Partial<Config> | undefined): Config => ({ ...DEFAULT_CONFIG, ...c, challenge: c?.challenge ? { ...c.challenge, count: c.challenge.count ?? 'all' } : null, split: { ...DEFAULT_CONFIG.split, ...c?.split }, variant: { ...DEFAULT_CONFIG.variant, ...c?.variant } })
export const emptyData = (): AppData => ({ sets: [], notes: [], kettlebell: [], marks: [], config: normalizeConfig(undefined) })

export interface Records { sets: SetEntry; notes: DayNote; kettlebell: KbSession; marks: Mark }
export type StoreName = keyof Records
export const STORES: StoreName[] = ['sets', 'notes', 'kettlebell', 'marks']
export interface Repository {
  load(): Promise<AppData>
  put<K extends StoreName>(store: K, rows: Records[K][]): Promise<void>
  remove(store: StoreName, keys: string[]): Promise<void>
  saveConfig(c: Config): Promise<void>
}
export const openDatabase = (name = DB_NAME) => openDB(name, DB_VERSION, {
    async upgrade(d, from, _to, tx) { for (let i = from; i < MIGRATIONS.length; i++) await MIGRATIONS[i](d as unknown as IDBPDatabase, tx as unknown as Upgrade) },
    blocking(_c, _b, e) { (e.target as IDBDatabase).close() },
  })
export async function openRepository(name = DB_NAME): Promise<Repository> {
  const db = await openDatabase(name)
  return {
    async load() {
      const data = emptyData()
      for (const s of STORES) (data[s] as unknown[]) = await db.getAll(s)
      data.config = normalizeConfig(await db.get('settings', 'config'))
      return data
    },
    async put(store, rows) { if (!rows.length) return; const tx = db.transaction(store, 'readwrite'); for (const r of rows) await tx.store.put(r); await tx.done },
    async remove(store, keys) { const tx = db.transaction(store, 'readwrite'); for (const k of keys) await tx.store.delete(k); await tx.done },
    async saveConfig(c) { await db.put('settings', c, 'config') },
  }
}
/** Kadar brskalnik shrambe ne dovoli, aplikacija dela naprej, vendar to pove. */
export const memoryRepository = (): Repository => ({ load: async () => emptyData(), put: async () => {}, remove: async () => {}, saveConfig: async () => {} })
