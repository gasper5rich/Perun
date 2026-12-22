import type { AppData, Workout } from '../domain/types'
import { STORES, emptyData, normalizeSettings } from './db'

export const exportData = (d: AppData) => JSON.stringify({ app: 'perun', format: 1, exportedAt: new Date().toISOString(), data: d })

const KEY = { workouts: 'id', days: 'date', measurements: 'id', goals: 'id', milestones: 'id', unlocks: 'achievementId' } as const
/** Združi varnostno kopijo z obstoječimi podatki; isti ID ostane en sam zapis. */
export function mergeBackup(current: AppData, text: string): AppData {
  const raw = JSON.parse(text)
  if (raw?.app !== 'perun' || raw.format !== 1 || typeof raw.data !== 'object') throw new Error('To ni varnostna kopija PERUN.')
  const out = { ...emptyData(), settings: normalizeSettings({ ...current.settings, ...(raw.data.settings ?? {}) }) }
  for (const s of STORES) {
    const k = KEY[s], map = new Map<string, unknown>()
    for (const r of [...(Array.isArray(raw.data[s]) ? raw.data[s] : []), ...current[s]] as Record<string, unknown>[]) if (typeof r?.[k] === 'string') map.set(r[k] as string, r)
    ;(out[s] as unknown[]) = [...map.values()]
  }
  out.workouts = out.workouts.filter(isWorkout)
  return out
}
const isWorkout = (w: Workout) => /^\d{4}-\d\d-\d\d$/.test(w.date) && Array.isArray(w.entries) && w.entries.every((e) => Array.isArray(e.sets))

/** Vstopna točka za Garmin in druge vire: že uvožene aktivnosti preskoči. */
export function importWorkouts(current: Workout[], incoming: Workout[]): Workout[] {
  const seen = new Set(current.filter((w) => w.externalId).map((w) => `${w.source}:${w.externalId}`))
  return incoming.filter((w) => {
    if (!w.externalId || !isWorkout(w)) return false
    const k = `${w.source}:${w.externalId}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
