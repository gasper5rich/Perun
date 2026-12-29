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
/**
 * POČEPI s kamero: za koliko metrov se spustijo ramena in boki.
 * Zadošča zgornji del telesa; kolena in stopala so lahko zunaj slike. Merilo so
 * razdalje med sklepi, ki jih model pozna v metrih, zato oddaljenost ni pomembna.
 * Smer »dol« določi trup med stojo, zato deluje tudi, če je slika kamere zasukana.
 */
export class SquatSignal {
  private near: { t: number; sh: [number, number]; hip: [number, number]; k: number }[] = []
  private base: { down: [number, number]; sh: number; hip: number; k: number } | null = null
  private med = new Median(3)
  private last = { d: 0, t: 0 }
  private low = 0
  /** najgloblja točka trenutnega počepa v metrih */
  private deep = 0
  /** Na voljo je stoja, iz katere merimo. */
  get ready() { return !!this.base }
  push(b: Body | null, t: number): number | null {
    const seen = b && Math.min(b.image[11].visibility ?? 1, b.image[12].visibility ?? 1) > 0.5
    // pri dnu zelo bližnja oseba zdrsne iz slike; če se je tik pred tem spuščala, je spodaj
    if (!seen) return this.base && this.last.d > 0.2 && t - this.last.t < 4000 ? 1 : null
    const p = (i: number): [number, number] => [b.image[i].x * b.aspect, b.image[i].y]
    const c = (i: number, j: number): [number, number] => [(p(i)[0] + p(j)[0]) / 2, (p(i)[1] + p(j)[1]) / 2]
    const sh = c(11, 12), hip = c(23, 24), k = scale(b)
    if (!k) return null
    if (!this.base) return this.calibrate(sh, hip, k, t)
    const { down, k: k0 } = this.base, along = (q: number[]) => q[0] * down[0] + q[1] * down[1]
    // hoja proti telefonu ali stran ni počep: izmeri stojo znova
    if (k / k0 > 1.5 || k / k0 < 0.62) { this.reset(); return null }
    const hipSeen = Math.min(b.image[23].visibility ?? 1, b.image[24].visibility ?? 1) > 0.6 && along(hip) < (down[0] ? b.aspect : 1) * 0.98
    const ds = (along(sh) - this.base.sh) / k0, dh = hipSeen ? (along(hip) - this.base.hip) / k0 : ds
    // predklon spusti samo ramena, počep pa tudi boke
    const d = this.med.push(hipSeen ? Math.min(ds, dh * 1.6) : ds)
    // počasno sledenje: vzravnanje se upošteva v dobri sekundi, poskok pa izhodišča skoraj ne premakne
    const rate = d < 0 ? 0.08 : !this.deep && d < 0.2 ? 0.02 : 0
    this.base.sh += ds * k0 * rate; this.base.hip += dh * k0 * rate
    // med ponovitvami marsikdo ne stoji čisto vzravnano, zato za »gor« zadošča vrnitev čez dobro polovico zadnjega spusta
    if (d >= 0.29) this.deep = Math.max(this.deep, d)
    const line = Math.min(0.24, Math.max(0.14, this.deep * 0.45))
    if (d < line) { this.low = t; this.deep = 0 }
    // kdor je dolgo nižje, se je prestavil
    else if (t - this.low > 12000) { this.reset(); return null }
    this.last = { d, t }
    // do črte je stoja, od 29 cm naprej počep
    return d < line ? clamp((d / line) * 0.38) : clamp(0.38 + ((d - line) / (0.29 - line)) * 0.3 + 0.001)
  }
  private reset() { this.base = null; this.near = []; this.med = new Median(3); this.last = { d: 0, t: 0 }; this.deep = 0 }
  /** Pol sekunde mirne stoje; če se kdo ves čas giblje, po sekundi in pol velja najvišja točka. */
  private calibrate(sh: [number, number], hip: [number, number], k: number, t: number) {
    this.near.push({ t, sh, hip, k })
    this.near = this.near.filter((n) => t - n.t < 1600)
    const span = (l: typeof this.near, f: (n: (typeof this.near)[0]) => number) => { const v = l.map(f); return Math.max(...v) - Math.min(...v) }
    const now = this.near.filter((n) => t - n.t < 550), steady = (l: typeof this.near) => l.length >= 3 && span(l, (n) => n.k) / k < 0.15
    const still = steady(now) && t - now[0].t >= 380 && Math.max(span(now, (n) => n.sh[0]), span(now, (n) => n.sh[1])) / k < 0.08
    if (!still && !(steady(this.near) && t - this.near[0].t >= 1400)) return null
    const v = [hip[0] - sh[0], hip[1] - sh[1]]
    const down: [number, number] = Math.abs(v[1]) >= Math.abs(v[0]) ? [0, Math.sign(v[1]) || 1] : [Math.sign(v[0]), 0]
    const along = (q: number[]) => q[0] * down[0] + q[1] * down[1]
    const top = (still ? now : this.near).reduce((a, n) => (along(n.sh) < along(a.sh) ? n : a))
    this.base = { down, sh: along(top.sh), hip: along(top.hip), k }
    this.low = t
    return 0
  }
}
/** Koliko višine slike meri en meter pri osebi. */
const scale = (b: Body) => {
  let img = 0, real = 0
  for (const [i, j] of [[11, 12], [11, 23], [12, 24]]) {
    const a = b.image[i], c = b.image[j], u = b.world[i], w = b.world[j]
    img += Math.hypot((a.x - c.x) * b.aspect, a.y - c.y); real += Math.hypot(u.x - w.x, u.y - w.y)
  }
  return real > 0.2 ? img / real : 0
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
