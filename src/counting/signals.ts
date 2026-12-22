import { clamp, Median } from './repCounter'

/** Obraz v sliki; mere so deleži višine slike, zato ločljivost ni pomembna. */
export interface FaceBox { size: number; y: number }
export interface Signal { push(v: unknown, t: number): number | null }

/**
 * SKLECE, telefon na tleh pod obrazom: bližje ko je obraz, večji je v sliki.
 * Izhodišče je najmanjši obraz zadnjih sekund. Čisto spodaj obraz pogosto preseže sliko
 * in ga model izgubi; če je tik pred tem rasel, to pomeni »spodaj«.
 */
export class FacePushSignal {
  private med = new Median(3)
  private hist: { t: number; s: number }[] = []
  private last = { r: 1, t: 0, rising: false }
  push(f: FaceBox | null, t: number): number | null {
    if (!f) return this.last.rising && this.last.r > 1.3 && t - this.last.t < 5000 ? 1 : null
    const s = this.med.push(f.size)
    this.hist.push({ t, s })
    while (this.hist.length > 20 && t - this.hist[0].t > 9000) this.hist.shift()
    const low = this.hist.map((h) => h.s).sort((a, b) => a - b), base = low[Math.floor(low.length * 0.1)]
    const r = s / base
    this.last = { r, t, rising: r > this.last.r - 0.02 }
    // 1,25-krat večji obraz je še zgoraj, 1,8-krat večji je spodaj
    return clamp(((r - 1.25) / (1.8 - 1.25)) * 0.4 + 0.3)
  }
}
/**
 * POČEPI, telefon stoji pred tabo: obraz se spusti za več kot višino obraza.
 * Merilo je velikost obraza, zato oddaljenost ni pomembna.
 */
export class FaceSquatSignal {
  private my = new Median(3)
  private hist: { t: number; y: number; s: number }[] = []
  private last = { d: 0, t: 0 }
  push(f: FaceBox | null, t: number): number | null {
    if (!f) return this.last.d > 0.9 && t - this.last.t < 5000 ? 1 : null
    const y = this.my.push(f.y)
    this.hist.push({ t, y, s: f.size })
    while (this.hist.length > 20 && t - this.hist[0].t > 9000) this.hist.shift()
    const top = [...this.hist].sort((a, b) => a.y - b.y), n = top[Math.floor(top.length * 0.1)]
    const d = (y - n.y) / n.s
    this.last = { d, t }
    return clamp(((d - 0.5) / (1.3 - 0.5)) * 0.4 + 0.3)
  }
}
export interface Point { x: number; y: number; z: number; visibility?: number }
export interface Body { image: Point[]; world: Point[]; aspect: number }
const angle = (a: Point, b: Point, c: Point) => {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], w = [c.x - b.x, c.y - b.y, c.z - b.z]
  const dot = u[0] * w[0] + u[1] * w[1] + u[2] * w[2]
  return (Math.acos(Math.max(-1, Math.min(1, dot / (Math.hypot(...u) * Math.hypot(...w) || 1)))) * 180) / Math.PI
}
/** Kot sklepa na strani, ki jo kamera vidi bolje. */
const joint = (b: Body, left: [number, number, number], right: [number, number, number]) => {
  const vis = (i: number[]) => Math.min(...i.map((k) => b.image[k].visibility ?? 1))
  const l = vis(left), r = vis(right)
  if (Math.max(l, r) < 0.5) return null
  const al = angle(b.world[left[0]], b.world[left[1]], b.world[left[2]]), ar = angle(b.world[right[0]], b.world[right[1]], b.world[right[2]])
  return Math.min(l, r) > 0.6 ? (al + ar) / 2 : l > r ? al : ar
}
/** SKLECE, celo telo: kot v komolcu, samo kadar trup ni pokonci. */
export class BodyPushSignal {
  private med = new Median(3)
  push(b: Body | null): number | null {
    if (!b) return null
    const p = b.image, sh = mid(p[11], p[12]), hip = mid(p[23], p[24]), wr = mid(p[15], p[16])
    // stoječa ali sedeča drža ter dvignjene roke niso skleca
    if (wr.y < sh.y || hip.y - sh.y > 1.6 * Math.abs(hip.x - sh.x) * b.aspect + 0.16) return null
    const a = joint(b, [11, 13, 15], [12, 14, 16])
    return a === null ? null : clamp((165 - this.med.push(a)) / (165 - 75))
  }
}
/** POČEPI, celo telo: kot v kolenu, potrjen s spustom bokov. */
export class BodySquatSignal {
  private med = new Median(3)
  private top: { t: number; h: number }[] = []
  push(b: Body | null, t: number): number | null {
    if (!b) return null
    const p = b.image, hip = mid(p[23], p[24]), ank = mid(p[27], p[28]), sh = mid(p[11], p[12])
    if (Math.min(p[23].visibility ?? 1, p[24].visibility ?? 1) < 0.4) return null
    const torso = Math.hypot((sh.x - hip.x) * b.aspect, sh.y - hip.y) || 1
    // višina bokov nad gležnji v dolžinah trupa; najvišja v zadnjih sekundah je stoja
    const h = (ank.y - hip.y) / torso
    this.top.push({ t, h })
    while (this.top.length > 20 && t - this.top[0].t > 9000) this.top.shift()
    const all = this.top.map((x) => x.h).sort((x, y) => y - x), stand = all[Math.floor(all.length * 0.1)]
    const drop = clamp((1 - h / Math.max(stand, 0.8)) / 0.5)
    const a = joint(b, [23, 25, 27], [24, 26, 28])
    const knee = a === null ? drop : clamp((170 - this.med.push(a)) / (170 - 85))
    return (knee + drop) / 2
  }
}
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** POČEPI, telefon v sprednjem žepu: stegno se iz navpične lege nagne proti vodoravni. */
export class TiltSignal {
  private rest: number[] | null = null
  private g = [0, 0, 0]
  push(a: { x: number; y: number; z: number } | null): number | null {
    if (!a) return null
    // nizkopasovni filter loči težnost od tresljajev
    this.g = this.g.every((x) => x === 0) ? [a.x, a.y, a.z] : this.g.map((x, i) => x * 0.8 + [a.x, a.y, a.z][i] * 0.2)
    const n = Math.hypot(...this.g)
    if (n < 3) return null
    const u = this.g.map((x) => x / n)
    if (!this.rest) this.rest = u
    const deg = (Math.acos(Math.max(-1, Math.min(1, u.reduce((s, x, i) => s + x * this.rest![i], 0)))) * 180) / Math.PI
    // počasi sledi majhnim premikom telefona v žepu
    if (deg < 15) this.rest = this.rest.map((x, i) => x * 0.995 + u[i] * 0.005)
    return clamp(deg / 75)
  }
}
