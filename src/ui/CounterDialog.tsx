import { useEffect, useRef, useState } from 'react'
import { METHODS, type Countable, type Method, type MethodId } from '../counting/methods'
import { Beeper, CountError, POCKET_MS, Session, type Live, type Problem } from '../counting/session'
import type { Body } from '../counting/signals'
import { NAMES, num, repsWord, VARIANTS, variantLabel } from '../domain/labels'
import { useStore } from '../storage/store'
import { Move, moveId, moveName, VariantPicker } from './Moves'
import { cameraReady, tap, useCameraReady, useOnline } from './net'
import { Dialog, Icon, ICONS } from './parts'

const TROUBLE: Record<Problem, string> = {
  'camera-denied': 'Kamera ni dovoljena. V Safariju jo dovoliš v nastavitvah strani, nato poskusi znova. V aplikaciji Claude kamera za to stran ni na voljo.',
  'camera-missing': 'Kamere ni mogoče odpreti. Morda jo uporablja druga aplikacija ali pa jo ta brskalnik blokira.',
  'motion-missing': 'Senzor gibanja tukaj ni na voljo ali ni dovoljen.',
  model: 'Štetja ni bilo mogoče naložiti. Prvič potrebuješ internetno povezavo, pozneje deluje tudi brez nje.',
}
const KEY = 'perun-stetje'
const remembered = (e: Countable): MethodId => { try { const m = JSON.parse(localStorage.getItem(KEY) ?? '{}')[e]; if (METHODS[e].some((x) => x.id === m)) return m } catch { /* ni shrambe */ } return METHODS[e][0].id }
const remember = (e: Countable, m: MethodId) => { try { localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY) ?? '{}'), [e]: m })) } catch { /* ni shrambe */ } }
/** Ena zvočna naprava za vso aplikacijo: na iPhonu jo sme prebuditi samo dotik gumba. */
export const beeper = new Beeper()
const known = (e: Countable) => { try { return !!JSON.parse(localStorage.getItem(KEY) ?? '{}')[e] } catch { return false } }
export interface CountedSet { n: number; variant: string }
const START: Live = { count: 0, depth: null, ready: false, down: false, seen: false, found: false }

export function CounterDialog({ exercise, onDone, onClose }: { exercise?: Countable; onDone: (e: Countable, sets: CountedSet[]) => void; onClose: () => void }) {
  const [ex, setEx] = useState<Countable>(exercise ?? 'pushups')
  const [method, setMethod] = useState<MethodId>(() => remembered(exercise ?? 'pushups'))
  const [step, setStep] = useState<'pick' | 'live' | 'sets'>('pick')
  const [sets, setSets] = useState<CountedSet[]>([]), [at, setAt] = useState(0), [open, setOpen] = useState(false)
  const { data, saveConfig } = useStore(), variant = VARIANTS[ex].some((v) => v[0] === data.config.variant[ex]) ? data.config.variant[ex] : VARIANTS[ex][0][0], now = useRef(variant)
  now.current = variant
  const choose = (v: string) => void saveConfig({ variant: { ...data.config.variant, [ex]: v } })
  const [live, setLive] = useState<Live>(START)
  const [loading, setLoading] = useState(false)
  const [trouble, setTrouble] = useState<Problem | null>(null)
  const [sound, setSound] = useState(true)
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [wait, setWait] = useState(0)
  const [sure, setSure] = useState(false)
  const video = useRef<HTMLVideoElement>(null), bones = useRef<HTMLCanvasElement>(null), session = useRef<Session | null>(null), beep = useRef(beeper), lock = useRef<{ release(): Promise<void> } | null>(null)
  const online = useOnline(), ready = useCameraReady(method, step), blocked = !online && ready === false && method !== 'touch' && method !== 'tilt'
  const m = METHODS[ex].find((x) => x.id === method) ?? METHODS[ex][0]

  const halt = () => { session.current?.stop(); session.current = null; void lock.current?.release().catch(() => {}); lock.current = null }
  useEffect(() => {
    // ob odhodu z aplikacije kamero vedno ugasnemo; prešteto ostane
    const hide = () => { if (document.visibilityState === 'hidden' && session.current) finish() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  })
  useEffect(() => () => { halt(); beep.current.close() }, [])
  useEffect(() => { if (!wait) return; const id = setTimeout(() => { setWait((w) => w - 1); if (wait <= 4 && wait > 1) beep.current.play('tick') }, 1000); return () => clearTimeout(id) }, [wait])

  const begin = async (face = facing) => {
    halt(); beep.current.on = sound; beep.current.unlock(); remember(ex, method)
    setTrouble(null); setLive(START); setStep('live'); setLoading(m.needs !== 'none')
    const s = new Session(ex, method, {
      live: setLive, body: (b) => drawBody(bones.current, video.current, b), ready: () => beep.current.play('ready'),
      rep: (n) => { beep.current.play(n % 10 === 0 ? 'ten' : 'rep'); tap(n % 10 === 0 ? [20, 40, 20] : 14) }, idle: () => finish(),
    })
    session.current = s
    const awake = (navigator as unknown as { wakeLock?: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock
    void awake?.request('screen').then((l) => { if (session.current === s) lock.current = l; else void l.release() }).catch(() => {})
    try { await s.start(video.current, face); if (session.current === s) { setLoading(false); if (method === 'tilt') setWait(Math.round((POCKET_MS - 1200) / 1000)) } }
    catch (e) { if (session.current === s) { halt(); setLoading(false); setTrouble(e instanceof CountError ? e.kind : 'model'); setStep(sets.length ? 'sets' : 'pick') } }
  }
  const finish = () => {
    const n = session.current?.count ?? 0
    halt(); setWait(0)
    if (n) { beep.current.play('end'); setSets((x) => [...x, { n, variant: now.current }]); setAt(sets.length) }
    setStep(n || sets.length ? 'sets' : 'pick')
  }
  const close = () => { if (step === 'live') return finish(); if (sets.some((s) => s.n > 0) && !sure) return setSure(true); onClose() }
  // kdor je način že izbral, začne šteti takoj; brez povezave in brez prenesene kamere najprej pokažemo izbiro
  useEffect(() => {
    if (!known(ex)) return
    let off = false
    void (async () => { if (!navigator.onLine && !(await cameraReady(method))) { if (!off) setMethod(METHODS[ex].find((x) => x.needs !== 'camera')!.id) } else if (!off) void begin() })()
    return () => { off = true }
  }, []) // eslint-disable-line
  const change = () => { if (session.current?.count) return finish(); halt(); setWait(0); setStep('pick') }
  const swap = (e: Countable) => { setEx(e); setMethod(remembered(e)); setTrouble(null) }
  const total = sets.reduce((a, b) => a + b.n, 0)
  const status = loading ? 'Pripravljam kamero …' : wait ? `Telefon v žep. Začetek čez ${wait}` : !live.ready ? (live.found && method === 'body' ? (ex === 'squats' ? 'Vidim te. Stoj pri miru.' : 'Vidim te. Pojdi v zgornji položaj.') : m.search) : method === 'touch' ? (live.count ? '' : m.search) : !live.seen ? 'Ne vidim te. ' + m.search : live.down ? 'Gor' : live.count ? 'Dol' : 'Začni'

  return (
    <Dialog className={`counter ${step} ${ex}`} label="Samodejno štetje" onClose={close}>
      <div className="counter-live" hidden={step !== 'live'} onPointerDown={() => { if (method === 'touch') session.current?.touch() }}>
        <video ref={video} className={`${m.needs === 'camera' ? '' : 'none'} ${facing === 'user' ? 'mirror' : ''}`} playsInline muted />
        <canvas ref={bones} hidden={method !== 'body'} className={facing === 'user' ? 'mirror' : ''} aria-hidden="true" />
        <div className="live-top" onPointerDown={(e) => e.stopPropagation()}>
          <Hold needed={method === 'tilt'} onStop={finish} />
          {!live.count && <button className="btn small" onClick={change}>Način</button>}
          {method === 'body' && <button className="btn small" onClick={() => { const f = facing === 'user' ? 'environment' : 'user'; setFacing(f); void begin(f) }} disabled={live.count > 0 || loading}>Obrni</button>}
        </div>
        <p className="live-variant">{moveName(ex, variant)}</p>
        <p className="live-count" aria-live="polite" aria-label={`${live.count} ${repsWord(live.count)}`} key={live.count}>{live.count}</p>
        <p className="live-status" role="status">{status}</p>
        {method !== 'touch' && <div className="gauge" aria-hidden="true"><i style={{ transform: `scaleY(${live.depth ?? 0})` }} className={live.down ? 'deep' : ''} /></div>}
      </div>
      {step !== 'live' && <div className="counter-page">
        <header><h2>{step === 'pick' ? 'Samodejno štetje' : NAMES[ex]}</h2><button className="round" aria-label="Zapri" onClick={close}><Icon d={ICONS.close} /></button></header>
        {sure && <div className="problem sure" role="alert"><p>Preštete serije še niso shranjene.</p><button className="link danger" onClick={onClose}>Zavrzi</button><button className="link" onClick={() => setSure(false)}>Obdrži</button></div>}
        {trouble && <p className="problem" role="alert">{TROUBLE[trouble]}</p>}
        {step === 'pick' ? <>
          {!exercise && <div className="chips">{(['pushups', 'squats'] as const).map((e) => <button key={e} aria-pressed={ex === e} onClick={() => swap(e)}>{NAMES[e]}</button>)}</div>}
          <button className="variant-row" aria-expanded={open} onClick={() => setOpen(!open)}><Move id={moveId(ex, variant)} play={false} /><span><small>Različica</small><b>{moveName(ex, variant)}</b></span><em>{open ? 'Skrij' : 'Zamenjaj'}</em></button>
          {open && <VariantPicker exercise={ex} value={variant} onChange={choose} />}
          <div className="methods" role="radiogroup" aria-label="Način štetja">{METHODS[ex].map((x) => <button key={x.id} role="radio" aria-checked={x.id === method} onClick={() => { setMethod(x.id); setTrouble(null) }}><Figure ex={ex} m={x.id} /><b>{x.title}</b><span>{x.how}</span></button>)}</div>
          {m.needs === 'camera' && ready !== null && <p className={`camera-note ${ready ? 'ok' : ''}`} role="status"><i />{ready ? 'Deluje tudi brez povezave.' : blocked ? 'Kamera deluje brez povezave šele, ko jo enkrat uporabiš s povezavo. Zdaj izberi način brez kamere.' : 'Prvič potrebuje povezavo (do 20 MB), pozneje deluje brez nje.'}</p>}
          <ol className="setup">{m.setup.map((s) => <li key={s}>{s}</li>)}</ol>
          <label className="check"><input id="stetje-zvok" type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />Pisk ob vsaki ponovitvi</label>
          <p className="muted">{note(m)} Serija se zaključi sama, ko 15 sekund ni nove ponovitve.</p>
          <button className={`btn primary begin ${ex}`} disabled={blocked} onClick={() => void begin()}>Začni</button>
        </> : <>
          <p className="sum"><b>{num(total)}</b> {repsWord(total)}</p>
          <p className="muted">Preveri število in različico. Napačno popraviš z dotikom.</p>
          {sets.map((s, i) => <div className={`set ${i === at ? 'at' : ''}`} key={i}><button className="set-kind" aria-pressed={i === at} onClick={() => setAt(i)}><Move id={moveId(ex, s.variant)} play={false} /><span><small>{i + 1}. serija</small>{variantLabel(ex, s.variant)}</span></button>
            <button className="round" aria-label="Ena manj" onClick={() => setSets(sets.map((v, k) => (k === i ? { ...v, n: Math.max(0, v.n - 1) } : v)))}><Icon d={ICONS.minus} /></button><strong>{s.n}</strong>
            <button className="round" aria-label="Ena več" onClick={() => setSets(sets.map((v, k) => (k === i ? { ...v, n: v.n + 1 } : v)))}><Icon d={ICONS.add} /></button><i /></div>)}
          {sets[at] && <div className="set-pick">{sets.length > 1 && <p className="muted">Različica za {at + 1}. serijo</p>}<VariantPicker key={at} exercise={ex} value={sets[at].variant} onChange={(v) => { setSets(sets.map((s, k) => (k === at ? { ...s, variant: v } : s))); if (at === sets.length - 1) choose(v) }} /></div>}
          <button className="btn" onClick={() => void begin()}>Nova serija</button>
          <button className={`btn primary keep ${ex}`} disabled={!total} onClick={() => onDone(ex, sets.filter((s) => s.n > 0))}>Zabeleži</button>
          <button className="link" onClick={() => setStep('pick')}>Spremeni način štetja</button>
        </>}
      </div>}
    </Dialog>
  )
}
const note = (m: Method) => m.needs === 'camera' ? 'Slika ostane v telefonu, ne snema se in nikamor se ne pošlje.' : m.needs === 'motion' ? 'Zaslon med vajo ostane prižgan. Konec pred iztekom potrdiš z daljšim pritiskom.' : 'Deluje v vsakem brskalniku.'

const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]]
/** Okostje čez sliko pokaže, kaj kamera v resnici spremlja. */
function drawBody(c: HTMLCanvasElement | null, v: HTMLVideoElement | null, b: Body | null) {
  if (!c || !v?.videoWidth) return
  if (c.width !== v.videoWidth || c.height !== v.videoHeight) { c.width = v.videoWidth; c.height = v.videoHeight }
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  if (!b) return
  g.strokeStyle = '#cdd2d8'; g.lineWidth = Math.max(3, c.height / 130); g.lineCap = 'round'
  for (const [i, j] of BONES) {
    const p = b.image[i], q = b.image[j]
    if (Math.min(p.visibility ?? 1, q.visibility ?? 1) < 0.5) continue
    g.beginPath(); g.moveTo(p.x * c.width, p.y * c.height); g.lineTo(q.x * c.width, q.y * c.height); g.stroke()
  }
}

/** V žepu se zaslona dotakne tudi blago, zato je tam za konec potreben daljši pritisk. */
function Hold({ needed, onStop }: { needed: boolean; onStop: () => void }) {
  const id = useRef(0), [held, setHeld] = useState(false)
  const off = () => { clearTimeout(id.current); setHeld(false) }
  if (!needed) return <button className="btn small" onClick={onStop}>Končaj serijo</button>
  return <button className={`btn small hold ${held ? 'held' : ''}`} onPointerDown={() => { setHeld(true); id.current = window.setTimeout(onStop, 1200) }} onPointerUp={off} onPointerLeave={off} onPointerCancel={off} onKeyDown={(e) => { if (e.key === 'Enter') onStop() }} onContextMenu={(e) => e.preventDefault()}>Drži za konec</button>
}
/** Skice postavitve telefona. */
function Figure({ ex, m }: { ex: Countable; m: MethodId }) {
  const plank = <><circle cx="42" cy="26" r="7" /><path d="M51 31 84 42 116 58M54 33 55 60" /></>
  const low = <><circle cx="42" cy="49" r="7" /><path d="M51 50 84 53 116 59M55 51 66 44 55 60" /></>
  const stand = <><circle cx="86" cy="13" r="6.500" /><path d="M86 21V41L85 53 85 66M86 26 78 37" /></>
  const squat = <><circle cx="86" cy="26" r="6.500" /><path d="M84 34 92 51 73 52 77 66M84 37 71 39" /></>
  return <svg className="figure" viewBox="0 0 124 72" aria-hidden="true"><path className="floor" d="M4 66H120" />
    {ex === 'pushups' ? <>{m === 'touch' ? low : plank}{m === 'body' ? <><path className="ray" d="M14 48 34 24M14 56 36 60" /><rect className="phone" x="6" y="42" width="6" height="22" rx="1.500" /></> : <>{m === 'face' && <path className="ray" d="M34 60 34 35M50 60 50 35" />}<rect className="phone" x="31" y="61" width="22" height="4" rx="1.500" /></>}</>
      : <>{m === 'tilt' ? <>{squat}<rect className="phone" x="76" y="46" width="13" height="5" rx="1.500" /></> : <>{stand}<g className="ghost">{squat}</g><path className="ray" d="M30 48 74 10M30 58 74 50" /><rect className="phone" x="22" y="44" width="6" height="21" rx="1.500" /></>}</>}
  </svg>
}
