import type { AppData, SetEntry } from '../domain/types'
import { emptyData, fromWorkouts, normalizeConfig, STORES } from './db'

export const exportData = (d: AppData) => JSON.stringify({ app: 'perun', format: 2, exportedAt: new Date().toISOString(), data: d })
const KEY = { sets: 'id', notes: 'date', kettlebell: 'date', marks: 'id' } as const
const okSet = (s: SetEntry) => !!s?.id && /^\d{4}-\d\d-\d\d$/.test(s.date) && s.reps > 0 && (s.exercise === 'pushups' || s.exercise === 'squats')

/** Združi kopijo z obstoječimi podatki; isti zapis ostane en sam. Sprejme tudi kopijo prejšnje različice. */
export function mergeBackup(current: AppData, text: string): AppData {
  const raw = JSON.parse(text)
  if (raw?.app !== 'perun' || !raw.data || ![1, 2].includes(raw.format)) throw new Error('To ni varnostna kopija PERUN.')
  const from: Partial<AppData> = raw.format === 1 ? { sets: fromWorkouts(raw.data.workouts ?? []) } : raw.data
  const out = { ...emptyData(), config: raw.format === 2 ? normalizeConfig(raw.data.config) : current.config }
  for (const s of STORES) {
    const map = new Map<string, unknown>()
    for (const r of [...(Array.isArray(from[s]) ? from[s]! : []), ...current[s]] as unknown as Record<string, unknown>[]) if (typeof r?.[KEY[s]] === 'string') map.set(r[KEY[s]] as string, r)
    ;(out[s] as unknown[]) = [...map.values()]
  }
  out.sets = out.sets.filter(okSet)
  return out
}
