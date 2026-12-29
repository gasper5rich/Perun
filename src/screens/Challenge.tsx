import { useEffect, useMemo, useState } from 'react'
import { formatDate } from '../domain/dates'
import { daysWord, NAMES, num } from '../domain/labels'
import { active, buildPlan } from '../domain/plan'
import type { Exercise } from '../domain/types'
import { useStore } from '../storage/store'
import { exportData } from '../storage/transfer'
import { Ladder, RampSlider } from '../ui/Ladder'
import { installed, isApple, prepareCamera, useCameraReady, useInstall, useOnline } from '../ui/net'
import { Icon, ICONS, Seg } from '../ui/parts'

/** Vse, kar se nastavi redko: cilj, lestvica, delo brez povezave, namestitev in kopija. */
export function ChallengePage({ onEdit }: { onEdit: () => void }) {
  const { run } = useStore(), { challenge, plan } = run!, on = active(challenge)
  return (
    <>
      <header className="page-top"><div><h1>Izziv</h1><p>{challenge.days} {daysWord(challenge.days)}, do {formatDate(plan.end)}</p></div><button className="btn" onClick={onEdit}>Uredi</button></header>
      <section className="band goals-out">{on.map((e) => <p key={e} className={e}><span>{NAMES[e]}</span><b>{num(challenge.goals[e])}</b></p>)}</section>
      <LadderCard />
      <Device />
      <Backup />
    </>
  )
}
/** Lestvica je vidna ves čas; pred začetkom se drsnik shrani sproti, med izzivom šele po potrditvi. */
function LadderCard() {
  const { run, totals, now, saveConfig } = useStore(), { challenge, state } = run!, on = active(challenge), [pick, setPick] = useState<Exercise>(on[0]), e = on.includes(pick) ? pick : on[0]
  const [ramp, setRamp] = useState<number | null>(null), [open, setOpen] = useState(false), before = state.phase === 'before'
  const plan = useMemo(() => buildPlan({ ...challenge, ramp: ramp ?? challenge.ramp }), [challenge, ramp])
  useEffect(() => { if (!before || ramp === null || ramp === challenge.ramp) return; const id = setTimeout(() => void saveConfig({ challenge: { ...challenge, ramp } }), 350); return () => clearTimeout(id) }, [ramp]) // eslint-disable-line
  return (
    <section className="band"><div className="head"><h2>Lestvica</h2>{on.length > 1 && <Seg label="Vaja" value={e} onChange={setPick} options={on.map((k) => [k, NAMES[k]])} />}</div>
      <Ladder plan={plan} exercise={e} totals={totals} now={now} />
      {before || open ? <RampSlider value={ramp ?? challenge.ramp} plan={plan} exercise={e} onChange={setRamp} /> : <button className="link" onClick={() => setOpen(true)}>Prilagodi strmino</button>}
      {open && !before && <><p className="muted">Spremeni se ves načrt, zato se lahko spremeni tudi tvoj plus ali minus.</p><div className="row"><button className="btn primary" disabled={ramp === null || ramp === challenge.ramp} onClick={() => { void saveConfig({ challenge: { ...challenge, ramp: ramp! }, catchUp: null }); setOpen(false); setRamp(null) }}>Shrani lestvico</button><button className="btn" onClick={() => { setOpen(false); setRamp(null) }}>Prekliči</button></div></>}
    </section>)
}


function Device() {
  const online = useOnline(), prompt = useInstall(), [stamp, setStamp] = useState(0), ready = useCameraReady('all', stamp), [step, setStep] = useState<[number, number] | null>(null), [bad, setBad] = useState(false), home = installed()
  const load = async () => { setBad(false); try { await prepareCamera((a, b) => setStep([a, b])) } catch { setBad(true) } setStep(null); setStamp(Date.now()) }
  return (
    <section className="band"><h2>Na tem telefonu</h2><ul className="facts">
      <li><Icon d={ICONS.camera} /><div><b>Štetje s kamero brez povezave</b><p>{ready ? 'Pripravljeno.' : bad ? 'Prenos ni uspel. Poskusi znova z dobro povezavo.' : !online ? 'Prenos je mogoč, ko boš spet povezan.' : 'Enkrat prenesi približno 20 MB, najbolje prek Wi-Fi.'}</p></div>
        {ready ? <span className="ok-mark"><Icon d={ICONS.check} /></span> : <button className="btn" disabled={!online || !!step} onClick={() => void load()}>{step ? `${step[0]} od ${step[1]}` : 'Prenesi'}</button>}</li>
      <li><Icon d={ICONS.phone} /><div><b>Namestitev</b><p>{home ? 'Perun je nameščen in deluje brez povezave.' : isApple() ? 'V Safariju odpri Deli in izberi »Dodaj na začetni zaslon«.' : prompt ? 'Odpiral se bo kot prava aplikacija.' : 'V meniju brskalnika izberi »Namesti aplikacijo«.'}</p></div>
        {home ? <span className="ok-mark"><Icon d={ICONS.check} /></span> : prompt && <button className="btn" onClick={() => void prompt.prompt()}>Namesti</button>}</li>
    </ul></section>
  )
}
function Backup() {
  const { data, restore } = useStore()
  const [mode, setMode] = useState<'' | 'out' | 'in'>(''), [paste, setPaste] = useState(''), [msg, setMsg] = useState('')
  const copy = async () => { try { await navigator.clipboard.writeText(exportData(data)); setMsg('Kopija je v odložišču. Prilepi jo v Beležke.') } catch { setMode('out'); setMsg('Označi besedilo in ga kopiraj.') } }
  return (
    <section className="band"><h2>Varnostna kopija</h2><p className="muted">Podatki so samo v tem telefonu. Kopija je besedilo in ne vsebuje slik.</p>
      <div className="row"><button className="btn" onClick={() => void copy()}>Kopiraj podatke</button><button className="btn" onClick={() => { setMode(mode === 'in' ? '' : 'in'); setMsg('') }}>Obnovi iz kopije</button></div>
      {mode === 'out' && <textarea id="k-ven" aria-label="Varnostna kopija" readOnly value={exportData(data)} onFocus={(e) => e.target.select()} />}
      {mode === 'in' && <><textarea id="k-noter" aria-label="Prilepi varnostno kopijo" value={paste} onChange={(e) => setPaste(e.target.value)} /><button className="btn primary" disabled={!paste.trim()} onClick={async () => { if (await restore(paste)) { setPaste(''); setMode(''); setMsg('Podatki so obnovljeni.') } }}>Obnovi</button></>}
      {msg && <p role="status">{msg}</p>}</section>
  )
}
