import type { AppData } from '../domain/types'
import { slots, slotHours, type Slot } from './slots'

/**
 * Spletna aplikacija se ob zaprtem zaslonu ne more zbuditi sama. Ob izbranih urah jo zato zbudi ntfy.sh (odprtokodna storitev,
 * tudi za lastno postavitev). Dobi samo naključno ime kanala, čase in naslov za dostavo; besedilo sestavi telefon iz svojih podatkov.
 */
const HOST = 'https://ntfy.sh', KEY = 'BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw-at69i0fM1CybVBcj7-QQXf4N_tPCgFnOXdRbQ5jrSrr9Yg9Lc'
const STORE = 'perun-opomniki', CACHE = 'opomniki-1', FILE = './opomniki.json'
interface Saved { topic: string; plan: string; sent: number[]; day: string }
export type Problem = 'denied' | 'offline' | 'busy' | 'failed'
export class RemindError extends Error { constructor(readonly kind: Problem) { super(kind) } }

const read = (): Saved | null => { try { return JSON.parse(localStorage.getItem(STORE) ?? 'null') } catch { return null } }
const write = (s: Saved | null) => { try { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE) } catch { /* ni shrambe */ } }
export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const enabled = () => supported() && Notification.permission === 'granted' && read() !== null
export const blocked = () => supported() && Notification.permission === 'denied'

const topicName = () => 'p' + Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, '0')).join('')
const bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
/** Brez posebnih glav, da brskalnik ne potrebuje predhodne poizvedbe. */
async function post(path: string, body: string, method = 'POST') {
  let r: Response
  try { r = await fetch(HOST + path, { method, body }) } catch { throw new RemindError(navigator.onLine ? 'failed' : 'offline') }
  if (r.status === 429) throw new RemindError('busy')
  if (!r.ok) throw new RemindError('failed')
}
async function subscription() {
  const reg = await navigator.serviceWorker.ready
  return (await reg.pushManager.getSubscription()) ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(KEY) })
}
async function register(topic: string) {
  const s = (await subscription()).toJSON()
  await post('/v1/webpush', JSON.stringify({ endpoint: s.endpoint, auth: s.keys?.auth, p256dh: s.keys?.p256dh, topics: [topic] }))
}
/** Besedila za service worker; osvežijo se ob vsaki spremembi podatkov. */
async function store(list: Slot[]) { const c = await caches.open(CACHE); await c.put(FILE, new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } })) }

let queue: Promise<unknown> = Promise.resolve()
const serial = <T,>(f: () => Promise<T>): Promise<T> => { const p = queue.then(f, f); queue = p.catch(() => {}); return p }
/** Uskladi opomnike s podatki. Ob drugih urah ali opravljenem dnevu zamenja kanal, zato stari opomniki ne pridejo več. */
const run = async (d: AppData, today: string, fresh = false) => {
  const old = read(), list = slots(d, new Date(), today).slice(0, 40) // storitev sprejme največ 60 zahtev naenkrat
  if (!old && !fresh) return
  await store(list)
  const c = d.config.challenge, todayLeft = list.some((s) => new Date(s.at * 1000).toDateString() === new Date().toDateString())
  const sign = JSON.stringify([slotHours(d), c?.start, c?.days]), expected = old?.sent.some((t) => t > Date.now() / 1000 + 60 && new Date(t * 1000).toDateString() === new Date().toDateString())
  let s = old
  if (!s || s.plan !== sign || (expected && !todayLeft)) { s = { topic: topicName(), plan: sign, sent: [], day: '' }; await register(s.topic); s.day = today; write(s) }
  else if (s.day !== today) { await register(s.topic); s.day = today; write(s) } // naročnina bi sicer po 60 dneh potekla
  const now = Date.now() / 1000
  s.sent = s.sent.filter((t) => t > now)
  for (const x of list) if (!s.sent.includes(x.at)) { await post(`/${s.topic}?at=${x.at}`, 'opomnik'); s.sent.push(x.at); write(s) }
}
export const sync = (d: AppData, today: string) => serial(() => run(d, today))
/** Klicati neposredno ob dotiku: iPhone sicer vprašanja za dovoljenje ne pokaže. */
export async function enable(d: AppData, today: string) {
  if ((await Notification.requestPermission()) !== 'granted') throw new RemindError('denied')
  try { await serial(() => run(d, today, true)) } catch (e) { throw e instanceof RemindError ? e : new RemindError(navigator.onLine ? 'failed' : 'offline') }
}
export const disable = () => serial(async () => {
  write(null); await caches.delete(CACHE)
  try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { const j = s.toJSON(); await s.unsubscribe(); await post('/v1/webpush', JSON.stringify({ endpoint: j.endpoint, auth: j.keys?.auth }), 'DELETE') } } catch { /* odjava na napravi zadostuje */ }
})
export const test = async () => { const s = read(); if (s) await post('/' + s.topic, 'poskus') }
export const nextAt = (): number | null => { const n = Date.now() / 1000; return (read()?.sent ?? []).filter((t) => t > n).sort((a, b) => a - b)[0] ?? null }
