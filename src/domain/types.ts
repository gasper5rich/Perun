// Osrednji podatkovni model. Vse ostalo (engine, zasloni, shramba) uvaža tipe od tod.

export type Category = 'pantheon' | 'sanctuaries' | 'relics'
export type Confidence = 'A' | 'B' | 'C'
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary'

export type SourceAccess =
  | 'read' // vsebina pregledana na povezavi
  | 'record' // preverjen bibliografski zapis ali povzetek, celota ni pregledana
  | 'via' // srednjeveški vir, povzet po navedenih raziskavah
export interface Source {
  id: string
  citation: string
  url?: string
  access: SourceAccess
}

export interface Entity {
  id: string
  slug: string
  name: string
  originalName: string
  alternateNames: string[]
  pronunciation: string
  category: Category
  entityType: string
  historicalPeriod: string
  geographicRegion: string
  shortDescription: string
  /** Zgodba: kdo ali kaj, ime, prostor, čas, vloga. */
  fullDescription: string[]
  historicalContext: string
  knownFacts: string[]
  probableInterpretations: string[]
  disputedInterpretations: string[]
  modernMeaning: string
  confidenceLevel: Confidence
  confidenceNote: string
  /** ID-ji iz data/sources.ts */
  primarySources: string[]
  secondarySources: string[]
  archaeologicalSources: string[]
  logoAsset: string
  illustrationAsset: string
  thumbnailAsset: string
  artisticInterpretationNote: string
  /** Izpeljano iz data/achievements.ts, nikoli vpisano ročno. */
  linkedAchievements: string[]
}

export type Exercise =
  | 'pushups' | 'squats' | 'pullups' | 'situps' | 'lunges' | 'dips' | 'burpees' | 'kettlebell' | 'otherStrength'
export type DistanceKind = 'walk' | 'run' | 'ride'
export type WorkoutType = 'strength' | 'walk' | 'run' | 'ride' | 'mobility' | 'sport'

export interface StrengthEntry { exercise: Exercise; sets: number[] }
export interface Workout {
  id: string
  /** lokalni datum YYYY-MM-DD */
  date: string
  createdAt: string
  updatedAt: string
  type: WorkoutType
  entries: StrengthEntry[]
  distanceKm: number
  minutes: number
  note: string
  /** 'simulated' se nikoli ne šteje */
  source: 'manual' | 'garmin' | 'simulated'
  /** ID v zunanjem sistemu; skupaj z `source` prepreči dvojni uvoz */
  externalId?: string
}
/** Zapis dneva brez treninga: počitek ali bolezen štejeta v program. */
export interface DayMark { date: string; kind: 'rest' | 'illness' }
export interface Measurement { id: string; date: string; metric: 'weight' | 'waist' | 'chest' | 'arm'; value: number }

export type GoalCategory = 'strength' | 'endurance' | 'transformation'
export interface Goal {
  id: string
  category: GoalCategory
  createdAt: string
  /** strength: max ponovitev v eni seriji; endurance: km v enem treningu; transformation: ciljna meritev */
  exercise?: Exercise
  distance?: DistanceKind
  metric?: Measurement['metric']
  direction?: 'up' | 'down'
  target: number
}
/** Trajni mejnik: ostane tudi, če se cilj pozneje spremeni ali izbriše. */
export interface Milestone { id: string; kind: 'goal' | 'week' | 'program'; category?: GoalCategory; days?: number; at: string }
/** Dolžino izbere uporabnik; `endDate` ima samo program v zgodovini. */
export interface Program { startDate: string; days: number; endDate?: string }
export interface Settings { weeklyTarget: number; program: Program | null; pastPrograms: Program[] }

export type ProgressType =
  | 'totalReps' | 'exerciseReps' | 'bestDisciplineReps' | 'workouts' | 'distanceKm' | 'trackedDays'
  | 'workoutTypes' | 'programDone' | 'programDays' | 'goalCategories' | 'weeklyGoals' | 'monthWorkouts' | 'personalRecords'
export interface UnlockCondition { type: ProgressType; exercise?: Exercise }

export interface Achievement {
  id: string
  slug: string
  name: string
  /** pogoj, zapisan za uporabnika */
  description: string
  message: string
  collection: Category
  unlockCondition: UnlockCondition
  progressType: ProgressType
  targetValue: number
  unit: string
  rarity: Rarity
  entityId: string
  /** glavni dosežek entitete ali spremljevalni */
  main: boolean
}
export interface Unlock { achievementId: string; unlockedAt: string }
export interface AchievementView extends Achievement {
  isUnlocked: boolean
  unlockedAt: string | null
  current: number
  ratio: number
}
export interface AppData {
  workouts: Workout[]
  days: DayMark[]
  measurements: Measurement[]
  goals: Goal[]
  milestones: Milestone[]
  unlocks: Unlock[]
  settings: Settings
}
