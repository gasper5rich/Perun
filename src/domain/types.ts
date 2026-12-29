export type Exercise = 'pushups' | 'squats'
export const EXERCISES: Exercise[] = ['pushups', 'squats']
export type PerExercise = Record<Exercise, number>

/** Ena serija. Vsi seštevki se vedno izračunajo iz serij, zato se nič ne more šteti dvakrat. */
export interface SetEntry {
  id: string
  date: string
  createdAt: string
  exercise: Exercise
  reps: number
  variant: string
  note: string
  /** preštela kamera, senzor ali dotik */
  auto: boolean
}
export interface DayNote { date: string; text: string }
export interface KbItem { done: boolean; kg: number; sets: number; reps: number }
/** En kettlebell trening na dan. */
export interface KbSession { date: string; items: Record<string, KbItem> }
/** Že proslavljen mejnik ali ročno odkljukan blok. */
export interface Mark { id: string }

export interface Challenge {
  start: string
  days: number
  goals: PerExercise
  /** prvi blok kot delež povprečnega dne; 1 = vsak dan enako */
  ramp: number
  /** 'all': v kumulativo šteje vse, kar je kdaj zabeleženo; 'start': samo od začetka izziva */
  count: 'all' | 'start'
}
export type Stage = 'before' | 'during' | 'after'
export interface Photo { id: string; date: string; createdAt: string; stage: Stage; data: ArrayBuffer; type: string }
/** Dodatek na dan, s katerim se zaostanek poravna do izbranega dne. */
export interface CatchUp { start: string; days: number; extra: PerExercise }
export interface Split { mode: 'blocks' | 'hours'; count: number; from: number; to: number; /** razmik obvestil v urah pri delu po blokih */ every?: number }
export interface Config {
  challenge: Challenge | null
  catchUp: CatchUp | null
  split: Split
  variant: Record<Exercise, string>
  /** 0 = ponedeljek */
  kbDays: number[]
}
export interface AppData { sets: SetEntry[]; notes: DayNote[]; kettlebell: KbSession[]; marks: Mark[]; config: Config }
