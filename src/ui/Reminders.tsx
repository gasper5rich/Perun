import { useEffect, useRef, useState } from 'react'
import { formatDate, today as todayKey, toKey } from '../domain/dates'
import type { Split } from '../domain/types'
import { blocked, disable, enable, enabled, nextAt, RemindError, supported, sync, test, type Problem } from '../remind/push'
import { useStore } from '../storage/store'
import { installed, isApple } from './net'

const TEXT: Record<Problem, string> = {
  denied: 'Obvestila niso dovoljena. Vklopiš jih v nastavitvah telefona pod Obvestila, Perun.', offline: 'Za nastavitev obvestil potrebuješ povezavo.',
  busy: 'Preveč sprememb naenkrat. Poskusi znova čez nekaj minut.', failed: 'Obvestil ni bilo mogoče vklopiti. Poskusi znova pozneje.',
}
const hhmm = (h: number) => `${h}:00`
/** Obvestila za razpored dneva: po urah ob vsaki uri, po blokih na izbran razmik. */
export function Reminders() {
  const { data, now, saveConfig } = useStore(), s = data.config.split, [on, setOn] = useState(enabled), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [, tick] = useState(0)
  const set = (o: Partial<Split>) => void saveConfig({ split: { ...s, ...o } }), hours = Array.from({ length: 24 }, (_, h) => h)
  useEffect(() => { if (!on) return; const id = setInterval(() => tick((n) => n + 1), 1500); return () => clearInterval(id) }, [on])
  const act = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); setMsg(''); try { await f(); setMsg(ok) } catch (e) { setMsg(TEXT[e instanceof RemindError ? e.kind : 'failed']) } setOn(enabled()); setBusy(false) }
  const need = !supported() ? (isApple() && !installed() ? 'Na iPhonu obvestila delujejo, ko Perun dodaš na začetni zaslon.' : 'Ta brskalnik obvestil ne podpira.') : blocked() ? TEXT.denied : '', at = on ? nextAt() : null, d = at ? new Date(at * 1000) : null
  return (
    <section className="remind"><div className="head"><h3>Obvestila</h3>{!need && (on ? <button className="link" disabled={busy} onClick={() => void act(disable, 'Obvestila so izklopljena.')}>Izklopi</button> : <button className="btn" disabled={busy} onClick={() => void act(() => enable(data, now), 'Obvestila so vklopljena.')}>{busy ? 'Vklapljam …' : 'Vklopi'}</button>)}</div>
      {need ? <p className="muted">{need}</p> : <>
        <p className="muted">{s.mode === 'hours' ? `Vsako uro od ${hhmm(s.from)} do ${hhmm(s.to)} dobiš obvestilo, koliko narediti in koliko še manjka.` : 'Med dnevom dobiš obvestilo, koliko ti še manjka in kateri blok je na vrsti.'}</p>
        {s.mode === 'blocks' && <div className="fields three"><label>Od<select id="op-od" value={s.from} onChange={(e) => { const from = +e.target.value; set({ from, to: Math.max(from, s.to) }) }}>{hours.map((h) => <option key={h} value={h}>{hhmm(h)}</option>)}</select></label><label>Do<select id="op-do" value={s.to} onChange={(e) => { const to = +e.target.value; set({ to, from: Math.min(to, s.from) }) }}>{hours.map((h) => <option key={h} value={h}>{hhmm(h)}</option>)}</select></label>
          <label>Na<select id="op-na" value={s.every ?? 2} onChange={(e) => set({ every: +e.target.value })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 1 ? '1 uro' : n === 2 ? '2 uri' : `${n} ure`}</option>)}</select></label></div>}
        {on && <p className="remind-on"><span>{d ? <>Naslednje {toKey(d) === todayKey() ? 'danes' : formatDate(toKey(d), {})} ob <b>{d.toLocaleTimeString('sl-SI', { hour: 'numeric', minute: '2-digit' })}</b></> : 'Za danes je vse opravljeno.'}</span><button className="link" disabled={busy} onClick={() => void act(test, 'Poslano. Obvestilo pride v nekaj sekundah.')}>Preizkusi</button></p>}
        <p className="muted small">{on ? 'Pripravljena so za tri dni vnaprej. Ko odpreš Perun, se podaljšajo.' : 'Ob izbranih urah te pokliče brezplačna storitev ntfy.sh. Dobi samo ure in naslov za dostavo, tvojih števil pa ne.'}</p></>}
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
/** Po vsaki spremembi podatkov tiho uskladi opomnike. */
export function useReminderSync() {
  const { data, now, run } = useStore(), last = useRef(data)
  last.current = data
  useEffect(() => { if (!enabled()) return; const go = () => void sync(last.current, now).catch(() => {}), id = setTimeout(go, 2500); addEventListener('online', go); return () => { clearTimeout(id); removeEventListener('online', go) } }, [data, now, !run])
}
