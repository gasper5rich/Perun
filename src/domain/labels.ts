import type { DistanceKind, Exercise, GoalCategory, Measurement, WorkoutType } from './types'
export const EXERCISES: Record<Exercise, string> = {
  pushups: 'Sklece', squats: 'Počepi', pullups: 'Zgibi', situps: 'Trebušnjaki', lunges: 'Izpadni koraki', dips: 'Sklece na bradlji',
  burpees: 'Vojaški poskoki', kettlebell: 'Zamahi z ročko', otherStrength: 'Druga vaja za moč',
}
export const TYPES: Record<WorkoutType, string> = { strength: 'Moč', walk: 'Hoja', run: 'Tek', ride: 'Kolo', mobility: 'Gibljivost', sport: 'Drug šport' }
export const DISTANCES: Record<DistanceKind, string> = { walk: 'Hoja', run: 'Tek', ride: 'Kolesarjenje' }
export const GOALS: Record<GoalCategory, string> = { strength: 'Moč', endurance: 'Vzdržljivost', transformation: 'Telesna preobrazba' }
export const METRICS: Record<Measurement['metric'], { label: string; unit: string }> = {
  waist: { label: 'Obseg pasu', unit: 'cm' }, chest: { label: 'Obseg prsi', unit: 'cm' }, arm: { label: 'Obseg nadlakti', unit: 'cm' }, weight: { label: 'Telesna masa', unit: 'kg' },
}
export const num = (n: number, d = 0) => n.toLocaleString('sl-SI', { maximumFractionDigits: d, useGrouping: 'always' })
/** Slovenska množina: 1, 2, 3–4, 5+ */
export const plural = (n: number, f: [string, string, string, string]) => {
  const m = Math.abs(n) % 100
  return m === 1 ? f[0] : m === 2 ? f[1] : m === 3 || m === 4 ? f[2] : f[3]
}
export const workoutsWord = (n: number) => plural(n, ['trening', 'treninga', 'treningi', 'treningov'])
export const repsWord = (n: number) => plural(n, ['ponovitev', 'ponovitvi', 'ponovitve', 'ponovitev'])
export const daysWord = (n: number) => plural(n, ['dan', 'dneva', 'dnevi', 'dni'])
