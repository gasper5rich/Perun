import { PROGRAM, workoutsNeeded } from '../data/achievements'
import { today, weekStart } from './dates'
import type { AppData, Exercise, GoalCategory, Program, Workout, WorkoutType } from './types'

export interface Stats {
  workouts: number
  totalReps: number
  reps: Partial<Record<Exercise, number>>
  distanceKm: number
  distance: Record<'walk' | 'run' | 'ride', number>
  trackedDays: number
  workoutTypes: WorkoutType[]
  weekWorkouts: number
  bestMonthWorkouts: number
  personalRecords: number
  records: Record<string, number>
  weeklyGoals: number
  goalCategories: GoalCategory[]
  /** trenutni program */
  program: { active: boolean; length: number; days: number; workouts: number; needed: number; done: boolean }
  /** različni zabeleženi dnevi v vseh programih skupaj */
  programDays: number
  /** zaključeni programi, dovolj dolgi za dosežek */
  programsDone: number
}

/**
 * Vsak zapis šteje natanko enkrat: ključ je ID, pri uvozu pa vir + zunanji ID.
 * Simulirani in neveljavni zapisi odpadejo. Seštevkov nikoli ne shranjujemo,
 * zato popravek ali izbris treninga ne more pustiti napačnega števca.
 */
export function countable(list: Workout[], now = today()): Workout[] {
  const ids = new Set<string>(), ext = new Set<string>(), out: Workout[] = []
  for (const w of list) {
    if (w.source === 'simulated' || w.date > now || ids.has(w.id)) continue
    const key = w.externalId ? `${w.source}:${w.externalId}` : null
    if (key && ext.has(key)) continue
    if (!hasContent(w)) continue
    ids.add(w.id)
    if (key) ext.add(key)
    out.push(w)
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
}
export const valid = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)
export const repsOf = (w: Workout) => w.entries.reduce((s, e) => s + e.sets.reduce((a, b) => a + valid(b), 0), 0)
export const hasContent = (w: Pick<Workout, 'entries' | 'distanceKm' | 'minutes'>) =>
  w.entries.some((e) => e.sets.some((s) => valid(s) > 0)) || valid(w.distanceKm) > 0 || valid(w.minutes) > 0

export function computeStats(data: AppData, now = today()): Stats {
  const ws = countable(data.workouts, now)
  const reps: Stats['reps'] = {}, distance = { walk: 0, run: 0, ride: 0 }
  const types = new Set<WorkoutType>(), days = new Set<string>(), months = new Map<string, number>()
  const records: Record<string, number> = {}
  let personalRecords = 0, weekWorkouts = 0
  const monday = weekStart(now)
  for (const w of ws) {
    types.add(w.type); days.add(w.date)
    months.set(w.date.slice(0, 7), (months.get(w.date.slice(0, 7)) ?? 0) + 1)
    if (w.date >= monday) weekWorkouts++
    const best: Record<string, number> = {}
    for (const e of w.entries) for (const s of e.sets) {
      const n = valid(s)
      if (!n) continue
      reps[e.exercise] = (reps[e.exercise] ?? 0) + n
      if (e.exercise !== 'otherStrength') best[e.exercise] = Math.max(best[e.exercise] ?? 0, n)
    }
    if (w.type === 'walk' || w.type === 'run' || w.type === 'ride') {
      const km = valid(w.distanceKm)
      distance[w.type] += km
      if (km) best[w.type] = km
    }
    // prvi rezultat postavi mero, šele izboljšava je rekord
    for (const [k, n] of Object.entries(best)) {
      if (records[k] !== undefined && n > records[k]) personalRecords++
      records[k] = Math.max(records[k] ?? 0, n)
    }
  }
  const marks = data.days.filter((d) => d.date <= now)
  for (const d of marks) days.add(d.date)
  for (const m of data.measurements) if (m.date <= now) days.add(m.date)

  /** Zabeleženi dnevi in treningi enega programa; več kot izbrana dolžina se ne šteje. */
  const inProgram = (p: Program) => {
    const inside = (d: string) => d >= p.startDate && (!p.endDate || d <= p.endDate)
    const own = [...new Set([...ws.map((w) => w.date), ...marks.map((d) => d.date)])].filter(inside).sort().slice(0, p.days)
    const last = own.at(-1) ?? ''
    return { own, workouts: ws.filter((w) => inside(w.date) && (own.length < p.days || w.date <= last || p === current)).length }
  }
  const current = data.settings.program
  const cur = current ? inProgram(current) : { own: [], workouts: 0 }
  const needed = current ? workoutsNeeded(current.days) : 0
  const allProgramDays = new Set([...data.settings.pastPrograms, ...(current ? [current] : [])].flatMap((p) => inProgram(p).own))
  return {
    workouts: ws.length,
    totalReps: Object.values(reps).reduce((a, b) => a + b, 0),
    reps, distance,
    distanceKm: Math.round((distance.walk + distance.run + distance.ride) * 100) / 100,
    trackedDays: days.size,
    workoutTypes: [...types],
    weekWorkouts,
    bestMonthWorkouts: Math.max(0, ...months.values()),
    personalRecords, records,
    weeklyGoals: data.milestones.filter((m) => m.kind === 'week').length,
    goalCategories: [...new Set(data.milestones.filter((m) => m.kind === 'goal').map((m) => m.category!))],
    program: { active: !!current, length: current?.days ?? 0, days: cur.own.length, workouts: cur.workouts, needed, done: !!current && cur.own.length >= current.days && cur.workouts >= needed },
    programDays: allProgramDays.size,
    programsDone: data.milestones.filter((m) => m.kind === 'program' && (m.days ?? 0) >= PROGRAM.awardFrom).length,
  }
}
