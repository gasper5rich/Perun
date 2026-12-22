import { ACHIEVEMENTS } from '../data/achievements'
import { fromKey, today, weekStart } from './dates'
import { computeStats, countable, valid, type Stats } from './stats'
import type { Achievement, AchievementView, AppData, Goal, Milestone, ProgressType, Unlock } from './types'

/** Ena funkcija na vrsto napredka. Nova vrsta pogoja = nova vrstica tukaj. */
const PROGRESS: Record<ProgressType, (s: Stats, a: Achievement) => number> = {
  totalReps: (s) => s.totalReps,
  exerciseReps: (s, a) => s.reps[a.unlockCondition.exercise!] ?? 0,
  // »druga vaja« zbira različne vaje, zato ne more biti ena disciplina
  bestDisciplineReps: (s) => Math.max(0, ...Object.entries(s.reps).filter(([k]) => k !== 'otherStrength').map(([, n]) => n)),
  workouts: (s) => s.workouts,
  distanceKm: (s) => s.distanceKm,
  trackedDays: (s) => s.trackedDays,
  workoutTypes: (s) => s.workoutTypes.length,
  programDone: (s) => s.programsDone,
  programDays: (s) => s.programDays,
  goalCategories: (s) => s.goalCategories.length,
  weeklyGoals: (s) => s.weeklyGoals,
  monthWorkouts: (s) => s.bestMonthWorkouts,
  personalRecords: (s) => s.personalRecords,
}
export const progressOf = (a: Achievement, s: Stats) => PROGRESS[a.progressType](s, a)

export function goalReached(g: Goal, data: AppData, now = today()): boolean {
  if (!(g.target > 0)) return false
  const since = g.createdAt.slice(0, 10)
  const ws = countable(data.workouts, now).filter((w) => w.date >= since)
  if (g.category === 'strength') return ws.some((w) => w.entries.some((e) => e.exercise === g.exercise && e.sets.some((r) => valid(r) >= g.target)))
  if (g.category === 'endurance') return ws.some((w) => w.type === g.distance && valid(w.distanceKm) >= g.target)
  return data.measurements.some((m) => m.metric === g.metric && m.date >= since && m.date <= now && (g.direction === 'up' ? m.value >= g.target : m.value <= g.target))
}

/** Novi trajni mejniki. ID je določen z vsebino, zato se mejnik ne more podvojiti. */
export function newMilestones(data: AppData, now = today(), stamp = new Date().toISOString()): Milestone[] {
  const have = new Set(data.milestones.map((m) => m.id)), out: Milestone[] = []
  for (const g of data.goals) {
    const id = `goal:${g.id}`
    if (!have.has(id) && goalReached(g, data, now)) out.push({ id, kind: 'goal', category: g.category, at: stamp })
  }
  const week = `week:${weekStart(now)}`
  const s = computeStats(data, now)
  if (!have.has(week) && data.settings.weeklyTarget > 0 && s.weekWorkouts >= data.settings.weeklyTarget) out.push({ id: week, kind: 'week', at: stamp })
  const p = data.settings.program
  // brez dovolj treningov se program ne more zaključiti samo s počitkom (glej stats.ts)
  if (p && s.program.done && !have.has(`program:${p.startDate}`)) out.push({ id: `program:${p.startDate}`, kind: 'program', days: p.days, at: stamp })
  return out
}

/**
 * Srce sistema. Čista funkcija: iz podatkov vrne samo NOVE mejnike in odklepe.
 * Obstoječih nikoli ne odstrani, zato sprememba cilja, izbris treninga ali
 * počitek ne vzamejo že pridobljenega dosežka.
 */
export function evaluate(data: AppData, now = today(), stamp = new Date().toISOString(), config = ACHIEVEMENTS): { milestones: Milestone[]; unlocks: Unlock[] } {
  const milestones = newMilestones(data, now, stamp)
  const stats = computeStats({ ...data, milestones: [...data.milestones, ...milestones] }, now)
  const have = new Set(data.unlocks.map((u) => u.achievementId))
  const unlocks = config.filter((a) => !have.has(a.id) && progressOf(a, stats) >= a.targetValue).map((a) => ({ achievementId: a.id, unlockedAt: stamp }))
  return { milestones, unlocks }
}

export function achievementViews(stats: Stats, unlocks: Unlock[], config = ACHIEVEMENTS): AchievementView[] {
  const by = new Map(unlocks.map((u) => [u.achievementId, u.unlockedAt]))
  return config.map((a) => {
    const unlockedAt = by.get(a.id) ?? null
    const current = progressOf(a, stats)
    return { ...a, unlockedAt, isUnlocked: !!unlockedAt, current, ratio: unlockedAt ? 1 : Math.min(1, current / a.targetValue) }
  })
}
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5)
