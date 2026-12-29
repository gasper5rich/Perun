import { addDays, daysBetween } from './dates'
import { EXERCISES, type AppData, type CatchUp, type Challenge, type Exercise, type PerExercise, type SetEntry, type Split } from './types'

export const DAYS_MAX = 1000
/** Dolžina ene stopnice: pri kratkem izzivu dan, pri običajnem 10 dni, pri zelo dolgem več. */
export const blockSize = (days: number) => (days <= 14 ? 1 : days <= 45 ? 5 : days <= 200 ? 10 : days <= 400 ? 20 : 50)
/** Ročna kljukica velja za točno ta začetek in to dolžino bloka. */
export const blockMark = (c: Challenge, b: number) => `${c.start}:blok${blockSize(c.days) === 10 ? '' : blockSize(c.days)}:${b}`
export const DEFAULT_CHALLENGE: Challenge = { start: '2027-01-05', days: 100, goals: { pushups: 43000, squats: 43000 }, ramp: 0.58, count: 'all' }
/** Meji drsnika: 1 = vsak dan enako, 0,1 = zelo strmo. */
export const RAMP_MIN = 0.1

export interface Block { index: number; from: number; to: number; start: string; end: string; daily: PerExercise; total: PerExercise; cumulative: PerExercise }
export interface Plan { dates: string[]; daily: Record<Exercise, number[]>; cumulative: Record<Exercise, number[]>; blocks: Block[]; end: string }

/**
 * Progresivna lestvica: dnevni cilj raste po blokih (glej blockSize), znotraj bloka je enak.
 * Vsota je vedno natanko cilj; kar ostane pri zaokroževanju, dobijo zadnji dnevi.
 */
export function dailyTargets(goal: number, days: number, ramp: number): number[] {
  if (goal <= 0) return Array(days).fill(0)
  const size = blockSize(days), n = Math.ceil(days / size), weight = (d: number) => { const b = Math.floor(d / size); return n === 1 ? 1 : ramp + ((2 - 2 * ramp) * b) / (n - 1) }
  const all = Array.from({ length: days }, (_, d) => weight(d)), sum = all.reduce((a, b) => a + b, 0)
  const step = goal / days >= 100 ? 10 : goal / days >= 20 ? 5 : 1
  const out = all.map((w) => Math.round((goal * w) / sum / step) * step)
  let diff = goal - out.reduce((a, b) => a + b, 0)
  for (let d = days - 1; diff !== 0; d = d === 0 ? days - 1 : d - 1) {
    const s = Math.sign(diff) * Math.min(Math.abs(diff), step)
    if (out[d] + s < 0) continue
    out[d] += s; diff -= s
  }
  return out
}
export function buildPlan(c: Challenge): Plan {
  const dates = Array.from({ length: c.days }, (_, i) => addDays(c.start, i))
  const daily = {} as Plan['daily'], cumulative = {} as Plan['cumulative']
  for (const e of EXERCISES) { daily[e] = dailyTargets(c.goals[e], c.days, c.ramp); let s = 0; cumulative[e] = daily[e].map((x) => (s += x)) }
  const size = blockSize(c.days), blocks = Array.from({ length: Math.ceil(c.days / size) }, (_, index): Block => {
    const from = index * size, to = Math.min(c.days, from + size) - 1, per = (f: (e: Exercise) => number) => ({ pushups: f('pushups'), squats: f('squats') })
    return { index, from, to, start: dates[from], end: dates[to], daily: per((e) => daily[e][from]), total: per((e) => cumulative[e][to] - (from ? cumulative[e][from - 1] : 0)), cumulative: per((e) => cumulative[e][to]) }
  })
  return { dates, daily, cumulative, blocks, end: dates[c.days - 1] }
}

export type DayStatus = 'done' | 'partial' | 'missed' | 'today' | 'future'
export type Totals = Map<string, PerExercise>
export function totalsByDate(sets: SetEntry[]): Totals {
  const m: Totals = new Map(), seen = new Set<string>()
  for (const s of sets) {
    if (seen.has(s.id) || !(s.reps > 0)) continue
    seen.add(s.id)
    const t = m.get(s.date) ?? { pushups: 0, squats: 0 }
    t[s.exercise] += s.reps
    m.set(s.date, t)
  }
  return m
}
export const NONE: PerExercise = { pushups: 0, squats: 0 }
export const active = (c: Challenge) => EXERCISES.filter((e) => c.goals[e] > 0)
export function dayStatus(c: Challenge, plan: Plan, totals: Totals, i: number, now: string): DayStatus {
  const t = totals.get(plan.dates[i]) ?? NONE, on = active(c)
  if (on.every((e) => t[e] >= plan.daily[e][i])) return plan.dates[i] > now ? 'future' : 'done'
  if (plan.dates[i] > now) return 'future'
  if (plan.dates[i] === now) return 'today'
  return on.some((e) => t[e] > 0) ? 'partial' : 'missed'
}

export interface ExerciseState {
  goal: number
  done: number
  ratio: number
  /** načrt do konca današnjega dne */
  expected: number
  today: number
  todayPlan: number
  /** današnji cilj skupaj z dodatkom za zaostanek, vendar ne več, kot do cilja še manjka */
  todayTarget: number
  /** + pred načrtom, − za načrtom; današnji dan se odšteje šele, ko mine */
  balance: number
  /** povprečje, potrebno od jutri do konca */
  neededPerDay: number
}
export interface State { day: number; phase: 'before' | 'during' | 'after'; daysLeft: number; daysToStart: number; ex: Record<Exercise, ExerciseState> }

export function computeState(c: Challenge, plan: Plan, totals: Totals, now: string, catchUp: CatchUp | null = null): State {
  const day = daysBetween(c.start, now), phase = day < 0 ? 'before' : day >= c.days ? 'after' : 'during'
  const ex = {} as State['ex']
  for (const e of EXERCISES) {
    let done = 0, before = 0
    for (const [d, t] of totals) { if (d > now || (c.count === 'start' && d < c.start)) continue; done += t[e]; if (d < now) before += t[e] }
    const goal = c.goals[e], today = totals.get(now)?.[e] ?? 0
    const todayPlan = phase === 'during' ? plan.daily[e][day] : 0
    const extra = catchUp && now >= catchUp.start && now < addDays(catchUp.start, catchUp.days) ? catchUp.extra[e] : 0
    const planBefore = phase === 'before' ? 0 : phase === 'after' ? goal : day > 0 ? plan.cumulative[e][day - 1] : 0
    const todayTarget = phase === 'during' ? Math.min(todayPlan + extra, Math.max(0, goal - before)) : 0
    const after = Math.max(0, c.days - day - 1)
    ex[e] = {
      goal, done, today, todayPlan, todayTarget, ratio: goal ? done / goal : 0,
      expected: planBefore + todayPlan,
      balance: phase === 'before' ? done : before - planBefore + (phase === 'during' ? Math.max(0, today - todayPlan) : today),
      neededPerDay: phase === 'during' && after ? Math.ceil(Math.max(0, goal - before - Math.max(today, todayTarget)) / after) : 0,
    }
  }
  return { day, phase, daysLeft: phase === 'after' ? 0 : phase === 'before' ? c.days : c.days - day, daysToStart: Math.max(0, -day), ex }
}
/** Današnji cilj je dosežen v vseh vajah izziva. */
export const dayDone = (c: Challenge, s: State) => s.phase === 'during' && active(c).every((e) => s.ex[e].today >= s.ex[e].todayTarget) && active(c).some((e) => s.ex[e].today > 0)
/** Dodatek na dan, da zaostanek izgine v izbranem številu dni. */
export const catchUpExtra = (s: State, days: number): PerExercise => ({
  pushups: Math.ceil(Math.max(0, -s.ex.pushups.balance) / days), squats: Math.ceil(Math.max(0, -s.ex.squats.balance) / days),
})

export interface SplitPart { label: string; amount: PerExercise; upTo: PerExercise; due: boolean }
/** Razdeli cilj na n delov, okroglih po 5; vsota je natanko cilj. */
export function divide(target: number, n: number): number[] {
  const out = Array(n).fill(Math.floor(target / n / 5) * 5) as number[]
  let left = target - out.reduce((a, b) => a + b, 0)
  for (let i = 0; left > 0; i = (i + 1) % n) { const s = Math.min(5, left); out[i] += s; left -= s }
  return out
}
export const splitCount = (s: Split) => (s.mode === 'hours' ? Math.max(1, s.to - s.from + 1) : s.count)
export function splitDay(target: PerExercise, s: Split, hour: number): SplitPart[] {
  const n = splitCount(s), p = divide(target.pushups, n), q = divide(target.squats, n)
  let a = 0, b = 0
  return p.map((x, i) => ({
    label: s.mode === 'hours' ? `${String(s.from + i).padStart(2, '0')}:00` : `${i + 1}.`,
    amount: { pushups: x, squats: q[i] }, upTo: { pushups: (a += x), squats: (b += q[i]) }, due: s.mode === 'hours' && s.from + i <= hour,
  })).filter((r) => r.amount.pushups + r.amount.squats > 0)
}
/** Mejniki na vsakih 10 %; vrne le nove. */
export function newMarks(data: AppData, state: State): { id: string; exercise: Exercise; step: number }[] {
  const have = new Set(data.marks.map((m) => m.id)), out: { id: string; exercise: Exercise; step: number }[] = []
  for (const e of EXERCISES) if (state.ex[e].goal > 0) for (let step = 1; step <= 10; step++) {
    const id = `${data.config.challenge!.count === 'all' ? 'vse' : data.config.challenge!.start}:${e}:${step}`
    if (state.ex[e].done >= (state.ex[e].goal * step) / 10 && !have.has(id)) out.push({ id, exercise: e, step })
  }
  return out
}
