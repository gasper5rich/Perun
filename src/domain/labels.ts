import type { Exercise } from './types'
export const NAMES: Record<Exercise, string> = { pushups: 'Sklece', squats: 'Počepi' }
export const VARIANTS: Record<Exercise, [id: string, label: string][]> = {
  pushups: [['classic', 'Klasične'], ['neutral', 'Ročaji'], ['wide', 'Široke'], ['narrow', 'Ožje'], ['diamond', 'Diamantne'], ['feet', 'Dvignjene noge']],
  squats: [['classic', 'Klasični'], ['sumo', 'Široki'], ['narrow', 'Ožji'], ['weighted', 'Z utežjo'], ['jump', 'S poskokom']],
}
export const variantLabel = (e: Exercise, v: string) => VARIANTS[e].find((x) => x[0] === v)?.[1] ?? VARIANTS[e][0][1]
export const QUICK_NOTES = ['Utrujeni komolci', 'Bolijo zapestja', 'Bolijo kolena', 'Lahkotno']
export const KB: { id: string; name: string; kg: number; sets: number; reps: number; unit: string }[] = [
  { id: 'halo', name: 'Kroženje okoli glave', kg: 8, sets: 2, reps: 8, unit: 'na stran' },
  { id: 'row', name: 'Enoročno veslanje', kg: 16, sets: 4, reps: 10, unit: 'na roko' },
  { id: 'swing', name: 'Zamahi', kg: 16, sets: 5, reps: 15, unit: 'ponovitev' },
  { id: 'carry', name: 'Kmečka hoja', kg: 16, sets: 4, reps: 30, unit: 'metrov' },
]
export const WEEKDAYS = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned']

export const num = (n: number, d = 0) => n.toLocaleString('sl-SI', { maximumFractionDigits: d, useGrouping: 'always' })
export const signed = (n: number) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : '0')
/** Slovenska množina: 1, 2, 3–4, 5+ */
export const plural = (n: number, f: [string, string, string, string]) => {
  const m = Math.abs(n) % 100
  return m === 1 ? f[0] : m === 2 ? f[1] : m === 3 || m === 4 ? f[2] : f[3]
}
export const repsWord = (n: number) => plural(n, ['ponovitev', 'ponovitvi', 'ponovitve', 'ponovitev'])
export const daysWord = (n: number) => plural(n, ['dan', 'dneva', 'dnevi', 'dni'])
export const exWord = (e: Exercise, n: number) => (e === 'pushups' ? plural(n, ['skleca', 'skleci', 'sklece', 'sklec']) : plural(n, ['počep', 'počepa', 'počepi', 'počepov']))
