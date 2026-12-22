/**
 * Števec ponovitev, neodvisen od kamere: prejme »globino« gibanja (0 = zgoraj, 1 = spodaj)
 * in prešteje šele cel krog zgoraj, spodaj, zgoraj. Dva različna praga preprečita,
 * da bi tresenje okoli ene meje štelo dvakrat.
 */
export interface CounterOptions { down: number; up: number; minMs: number; maxMs: number; hold: number }
export const DEFAULTS: CounterOptions = { down: 0.68, up: 0.38, minMs: 450, maxMs: 12000, hold: 2 }

export type Phase = 'search' | 'up' | 'down'
export class RepCounter {
  count = 0
  phase: Phase = 'search'
  private streak = 0
  private leftUp = 0
  constructor(private o: CounterOptions = DEFAULTS) {}
  /** Vrne true, ko je ponovitev končana. */
  push(depth: number, t: number): boolean {
    const { down, up, minMs, maxMs, hold } = this.o
    const wants: Phase | null = depth >= down ? 'down' : depth <= up ? 'up' : null
    if (wants === null || wants === this.phase || (this.phase === 'search' && wants === 'down')) {
      if (wants === 'up') this.leftUp = t
      this.streak = 0
      return false
    }
    if (++this.streak < hold) return false
    this.streak = 0
    const from = this.phase
    this.phase = wants
    if (wants === 'down') return false
    const took = t - this.leftUp
    this.leftUp = t
    // prehitro je trzljaj, prepočasi pa počitek na tleh
    if (from !== 'down' || took < minMs || took > maxMs) return false
    this.count++
    return true
  }
}
/** Mediana zadnjih vrednosti: en sam napačen posnetek ne premakne rezultata. */
export class Median {
  private v: number[] = []
  constructor(private n = 3) {}
  push(x: number) { this.v.push(x); if (this.v.length > this.n) this.v.shift(); return [...this.v].sort((a, b) => a - b)[this.v.length >> 1] }
}
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
