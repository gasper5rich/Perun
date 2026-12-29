import type { Countable, MethodId } from './methods'
import { signalFor } from './methods'
import { RepCounter } from './repCounter'
import type { Body } from './signals'
import type { Finder } from './vision'

/** `found`: v sliki je oseba, tudi če meritev še ni pripravljena. */
export interface Live { count: number; depth: number | null; ready: boolean; down: boolean; seen: boolean; found: boolean }
export type Problem = 'camera-denied' | 'camera-missing' | 'motion-missing' | 'model'
export class CountError extends Error { constructor(public kind: Problem) { super(kind) } }
/** Po toliko časa brez ponovitve se serija sama zaključi, ker so roke zasedene. */
export const IDLE_MS = 15000
export const POCKET_MS = 8000
const TOUCH_GAP = 600

/** Ena serija: poveže vir (kamera, senzor, dotik), signal in števec. */
export class Session {
  private counter = new RepCounter()
  private stops: (() => void)[] = []
  private live: Live = { count: 0, depth: null, ready: false, down: false, seen: false, found: false }
  private dead = false
  private lastRep = 0
  private lastSeen = 0
  private lastFound = 0
  constructor(private exercise: Countable, private method: MethodId, private on: { live(l: Live): void; body?(b: Body | null): void; ready(): void; rep(n: number): void; idle(): void }) {}

  /** Kliči neposredno iz dotika, sicer iOS zavrne dovoljenje. */
  async start(video: HTMLVideoElement | null, facing: 'user' | 'environment' = 'user') {
    if (this.method === 'touch') { this.live.ready = true; this.emit(); return this.watchIdle() }
    if (this.method === 'tilt') await this.startTilt()
    else await this.startCamera(video!, facing)
    this.watchIdle()
  }
  /** Dotik zaslona (z nosom); dva prehitra dotika sta en sam. */
  touch(t = performance.now()) {
    if (this.dead || (this.live.count && t - this.lastRep < TOUCH_GAP)) return
    this.live.count++; this.rep(t)
  }
  stop() { this.dead = true; this.stops.splice(0).forEach((f) => { try { f() } catch { /* že ustavljeno */ } }) }
  get count() { return this.live.count }

  private rep(t: number) { this.lastRep = t; this.on.rep(this.live.count); this.emit() }
  private emit() { if (!this.dead) this.on.live({ ...this.live }) }
  private feed(depth: number | null, t: number) {
    if (depth !== null) {
      const was = this.counter.phase, done = this.counter.push(depth, t)
      this.lastSeen = t
      this.live.down = this.counter.phase === 'down'
      if (was === 'search' && this.counter.phase === 'up') { this.live.ready = true; this.on.ready() }
      if (done) { this.live.count = this.counter.count; this.live.depth = depth; this.live.seen = true; return this.rep(t) }
    }
    this.live.depth = depth
    this.live.seen = t - this.lastSeen < 2500 && this.lastSeen > 0
    this.emit()
  }
  private watchIdle() {
    const id = setInterval(() => { if (this.live.count > 0 && performance.now() - this.lastRep > IDLE_MS) { clearInterval(id); this.on.idle() } }, 500)
    this.stops.push(() => clearInterval(id))
  }
  private async startCamera(video: HTMLVideoElement, facing: 'user' | 'environment') {
    if (!navigator.mediaDevices?.getUserMedia) throw new CountError('camera-missing')
    const loading = import('./vision').then((v): Promise<Finder<unknown>> => (this.method === 'face' ? v.faceFinder() : v.bodyFinder()))
    loading.catch(() => {})
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }) }
    catch (e) { void loading.then((f) => f.close(), () => {}); throw new CountError((e as Error).name === 'NotAllowedError' ? 'camera-denied' : 'camera-missing') }
    const off = () => { stream.getTracks().forEach((t) => t.stop()); video.srcObject = null }
    if (this.dead) return off()
    this.stops.push(off)
    video.srcObject = stream
    await video.play().catch(() => {})
    let finder: Finder<unknown>
    try { finder = await loading } catch { this.stop(); throw new CountError('model') }
    if (this.dead) return finder.close()
    const signal = signalFor(this.exercise, this.method)
    let raf = 0, last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      // 16 slik na sekundo zadošča in varčuje z baterijo
      if (now - last < 60 || video.readyState < 2 || !video.videoWidth) return
      last = now
      const hit = finder.find(video, now)
      if (hit) this.lastFound = now
      this.live.found = !!hit || (this.lastFound > 0 && now - this.lastFound < 800)
      if (this.method === 'body') this.on.body?.(hit as Body | null)
      this.feed(signal.push(hit as never, now), now)
    }
    raf = requestAnimationFrame(loop)
    this.stops.push(() => { cancelAnimationFrame(raf); finder.close() })
  }
  private async startTilt() {
    // v okviru claude.ai je treba najprej vprašati stran, drugje kličemo naravnost iz dotika
    const host = (window as unknown as { claude?: { use(n: string): Promise<{ request(x: string[]): Promise<unknown> } | null> } }).claude
    if (host) await Promise.race([host.use('permissions').then((p) => p?.request(['motion'])).catch(() => {}), new Promise((r) => setTimeout(r, 3000))])
    type Ask = { requestPermission?: () => Promise<string> }
    if (typeof DeviceMotionEvent === 'undefined') throw new CountError('motion-missing')
    try { if ((await (DeviceMotionEvent as unknown as Ask).requestPermission?.()) === 'denied') throw 0 } catch { throw new CountError('motion-missing') }
    const signal = signalFor('squats', 'tilt'), from = performance.now() + POCKET_MS
    let heard = false
    const move = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity, now = performance.now()
      if (g?.x == null) return
      heard = true
      if (now >= from) this.feed(signal.push({ x: g.x, y: g.y!, z: g.z! } as never, now), now)
    }
    addEventListener('devicemotion', move)
    this.stops.push(() => removeEventListener('devicemotion', move))
    await new Promise((r) => setTimeout(r, 1200))
    if (!heard) { this.stop(); throw new CountError('motion-missing') }
  }
}

/** Kratki toni, da med vajo ni treba gledati zaslona. */
export class Beeper {
  private ctx: AudioContext | null = null
  on = true
  unlock() { try { this.ctx ??= new AudioContext(); void this.ctx.resume() } catch { /* brez zvoka */ } }
  play(kind: 'rep' | 'ten' | 'ready' | 'end' | 'tick') {
    if (!this.on || !this.ctx) return
    const notes = { rep: [880], ten: [880, 1320], ready: [660, 990], end: [880, 660, 440], tick: [520] }[kind], t = this.ctx.currentTime
    notes.forEach((f, i) => { const o = this.ctx!.createOscillator(), g = this.ctx!.createGain(), s = t + i * 0.13; o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.5, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.12); o.connect(g).connect(this.ctx!.destination); o.start(s); o.stop(s + 0.13) })
  }
  close() { void this.ctx?.close().catch(() => {}); this.ctx = null }
}
