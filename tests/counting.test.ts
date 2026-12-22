import { describe, expect, it } from 'vitest'
import { RepCounter } from '../src/counting/repCounter'
import { BodyPushSignal, FacePushSignal, FaceSquatSignal, TiltSignal, type Body, type FaceBox } from '../src/counting/signals'

const FPS = 16
/** n ponovitev s periodo `per`; vrne delež globine 0..1 za vsak posnetek */
const wave = (n: number, per = 1.8, rest = 1.5) => Array.from({ length: Math.round((n * per + rest * 2) * FPS) }, (_, i) => { const t = i / FPS - rest; return t < 0 || t > n * per ? 0 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / per) })
const count = <T,>(s: { push(x: T, t: number): number | null }, xs: T[]) => { const c = new RepCounter(); xs.forEach((x, i) => { const t = (i * 1000) / FPS, d = s.push(x, t); if (d !== null) c.push(d, t) }); return c.count }
const raw = { push: (x: number) => x }

describe('števec ponovitev', () => {
  it('šteje cele kroge', () => { expect(count(raw, wave(12))).toBe(12); expect(count(raw, wave(20, 0.9))).toBe(20) })
  it('polovičnih gibov ne šteje', () => expect(count(raw, wave(10).map((x) => x * 0.6))).toBe(0))
  it('začetek spodaj ne šteje kot ponovitev', () => expect(count(raw, [...Array(20).fill(1), ...Array(20).fill(0)])).toBe(0))
  it('tresenje okoli praga ne podvaja', () => expect(count(raw, wave(6).map((x, i) => x + (i % 2 ? 0.06 : -0.06)))).toBe(6))
  it('posamezen napačen posnetek ne šteje', () => expect(count(raw, Array.from({ length: 200 }, (_, i) => (i % 23 === 0 ? 1 : 0)))).toBe(0))
  it('dolg počitek na tleh ni ponovitev', () => expect(count(raw, [...Array(30).fill(0), ...Array(16 * 14).fill(1), ...Array(30).fill(0)])).toBe(0))
})
describe('sklece z obrazom', () => {
  // velikost obraza je obratno sorazmerna z razdaljo: 50 cm zgoraj, 12 cm spodaj
  const face = (x: number, lose = 9): FaceBox | null => { const d = 0.5 - 0.38 * x, size = 0.13 / d; return size > lose ? null : { size, y: 0.5 } }
  it('približevanje obraza', () => expect(count(new FacePushSignal(), wave(12).map((x) => face(x)))).toBe(12))
  it('tudi če kamera obraz spodaj izgubi', () => expect(count(new FacePushSignal(), wave(12).map((x) => face(x, 0.6)))).toBe(12))
  it('odhod iz slike in kimanje ne štejeta', () => { expect(count(new FacePushSignal(), wave(5).map((x) => (x > 0.3 ? null : { size: 0.26, y: 0.5 })))).toBe(0); expect(count(new FacePushSignal(), wave(9).map((x) => ({ size: 0.26 * (1 + 0.2 * x), y: 0.5 })))).toBe(0) })
})
it('počepi z obrazom: spust za več kot višino obraza', () => {
  expect(count(new FaceSquatSignal(), wave(10, 2.2).map((x) => ({ size: 0.15, y: 0.25 + 0.33 * x })))).toBe(10)
  expect(count(new FaceSquatSignal(), wave(10, 2.2).map((x) => ({ size: 0.15, y: 0.25 + 0.05 * x })))).toBe(0)
})
it('počepi v žepu: naklon stegna, ne glede na obrnjenost telefona', () => {
  const g = (deg: number, flip = 1) => ({ x: 0.4, y: -9.8 * Math.cos((deg * Math.PI) / 180) * flip, z: 9.8 * Math.sin((deg * Math.PI) / 180) })
  for (const f of [1, -1]) expect(count(new TiltSignal(), wave(8, 2.4).map((x) => g(80 * x, f)))).toBe(8)
  expect(count(new TiltSignal(), wave(8, 1).map((x) => g(25 * x)))).toBe(0) // hoja
})
it('sklece s celim telesom ne štejejo stoječe osebe', () => {
  const p = (x: number, y: number) => ({ x, y, z: 0, visibility: 1 })
  const body = (standing: boolean): Body => { const image = Array.from({ length: 33 }, () => p(0.5, 0.5)); image[11] = image[12] = p(0.5, 0.3); image[23] = image[24] = standing ? p(0.5, 0.6) : p(0.8, 0.35); image[15] = image[16] = p(0.5, 0.5); const world = image.map((q) => ({ ...q })); world[13] = world[14] = p(0.6, 0.4); return { image, world, aspect: 1 } }
  expect(new BodyPushSignal().push(body(true))).toBeNull(); expect(new BodyPushSignal().push(body(false))).not.toBeNull()
})
