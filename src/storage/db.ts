import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb'
import type { AppData, DayMark, Goal, Measurement, Milestone, Settings, Unlock, Workout } from '../domain/types'

/**
 * Podatkovna plast: IndexedDB, ločena shramba na vrsto zapisa.
 * MIGRACIJE: DB_VERSION povečaj in dodaj nov korak na konec seznama; starih nikoli ne spreminjaj.
 */
export const DB_NAME = 'perun'
type Upgrade = IDBPTransaction<unknown, string[], 'versionchange'>
const MIGRATIONS: ((db: IDBPDatabase, tx: Upgrade) => void | Promise<void>)[] = [
  // v1: treningi, dnevi, meritve, cilji, nastavitve
  (db) => {
    db.createObjectStore('workouts', { keyPath: 'id' })
    db.createObjectStore('days', { keyPath: 'date' })
    db.createObjectStore('measurements', { keyPath: 'id' })
    db.createObjectStore('goals', { keyPath: 'id' })
    db.createObjectStore('settings')
  },
  // v2: Kronike moči
  (db) => {
    db.createObjectStore('milestones', { keyPath: 'id' })
    db.createObjectStore('unlocks', { keyPath: 'achievementId' })
  },
  // v3: dolžina programa je prosta; stari program je bil 90-dnevni
  async (_db, tx) => {
    const st = tx.objectStore('settings'), old = await st.get('main')
    if (old) await st.put(normalizeSettings(old), 'main')
  },
]
export const normalizeSettings = (s: Partial<Settings>): Settings => ({
  ...DEFAULT_SETTINGS, ...s,
  program: s.program ? { ...s.program, days: s.program.days || 90 } : null,
  pastPrograms: Array.isArray(s.pastPrograms) ? s.pastPrograms : [],
})
export const DB_VERSION = MIGRATIONS.length
export const DEFAULT_SETTINGS: Settings = { weeklyTarget: 3, program: null, pastPrograms: [] }
export const emptyData = (): AppData => ({ workouts: [], days: [], measurements: [], goals: [], milestones: [], unlocks: [], settings: { ...DEFAULT_SETTINGS } })

export interface Records { workouts: Workout; days: DayMark; measurements: Measurement; goals: Goal; milestones: Milestone; unlocks: Unlock }
export type StoreName = keyof Records
export const STORES: StoreName[] = ['workouts', 'days', 'measurements', 'goals', 'milestones', 'unlocks']

/** Vmesnik, ki ga pozneje lahko izpolni tudi sinhronizacija z računom. */
export interface Repository {
  load(): Promise<AppData>
  put<K extends StoreName>(store: K, rows: Records[K][]): Promise<void>
  remove(store: 'workouts' | 'days' | 'measurements' | 'goals', key: string): Promise<void>
  saveSettings(s: Settings): Promise<void>
}

export async function openRepository(name = DB_NAME): Promise<Repository> {
  const db = await openDB(name, DB_VERSION, {
    async upgrade(d, from, _to, tx) { for (let i = from; i < MIGRATIONS.length; i++) await MIGRATIONS[i](d as unknown as IDBPDatabase, tx as unknown as Upgrade) },
    blocking(_c, _b, e) { (e.target as IDBDatabase).close() },
  })
  return {
    async load() {
      const data = emptyData()
      for (const s of STORES) (data[s] as unknown[]) = await db.getAll(s)
      data.settings = normalizeSettings((await db.get('settings', 'main')) ?? {})
      return data
    },
    async put(store, rows) {
      if (!rows.length) return
      const tx = db.transaction(store, 'readwrite')
      for (const r of rows) {
        // odklep in mejnik sta trajna: prvi zapis (in njegov datum) obvelja
        if (store === 'unlocks' || store === 'milestones') {
          const key = store === 'unlocks' ? (r as Unlock).achievementId : (r as Milestone).id
          if (await tx.store.get(key)) continue
        }
        await tx.store.put(r)
      }
      await tx.done
    },
    async remove(store, key) { await db.delete(store, key) },
    async saveSettings(s) { await db.put('settings', s, 'main') },
  }
}
/** Kadar brskalnik shrambe ne dovoli, aplikacija dela naprej, vendar to pove. */
export function memoryRepository(): Repository {
  return { load: async () => emptyData(), put: async () => {}, remove: async () => {}, saveSettings: async () => {} }
}
