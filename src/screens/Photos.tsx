import { useRef, useState } from 'react'
import { formatDate, short } from '../domain/dates'
import { exWord, num } from '../domain/labels'
import { active } from '../domain/plan'
import type { Stage } from '../domain/types'
import { addPhoto, removePhoto, saveOut, usePhotos, type Shot } from '../storage/photos'
import { useStore } from '../storage/store'
import { Dialog, Icon, ICONS } from '../ui/parts'
import { PhotoCamera } from '../ui/PhotoCamera'

const STAGES: [Stage, string, string][] = [['before', 'Pred', 'Izhodišče, s katerim boš primerjal.'], ['during', 'Med', 'Najbolje enkrat na 10 dni, ob isti uri.'], ['after', 'Po', 'Ko je kip končan.']]
const NAME = Object.fromEntries(STAGES.map(([k, l]) => [k, l])) as Record<Stage, string>
export function Photos() {
  const photos = usePhotos(), { now, run } = useStore(), [cam, setCam] = useState<Stage | null>(null), [view, setView] = useState<string | null>(null), [err, setErr] = useState(''), file = useRef<HTMLInputElement>(null), want = useRef<Stage>('before')
  const cur = photos.find((p) => p.id === view), first = photos.find((p) => p.stage === 'before') ?? photos[0], rest = photos.filter((p) => p.id !== first?.id).reverse(), last = rest.find((p) => p.stage === 'after') ?? rest[0]
  const [a, setA] = useState(''), [b, setB] = useState(''), A = photos.find((p) => p.id === a) ?? first, B = photos.find((p) => p.id === b) ?? last
  const phase = run!.state.phase, next: Stage = !photos.some((p) => p.stage === 'before') ? 'before' : phase === 'after' ? 'after' : 'during'
  const take = async (l: FileList | null) => { setErr(''); try { for (const f of Array.from(l ?? [])) await addPhoto(f, want.current, f.lastModified ? new Date(f.lastModified).toLocaleDateString('sv-SE') : now) } catch { setErr('Te slike ni bilo mogoče odpreti ali shraniti.') } if (file.current) file.current.value = '' }
  const opt = (p: Shot) => <option key={p.id} value={p.id}>{NAME[p.stage]}, {short(p.date)}</option>
  return (
    <>
      {A && B && A.id !== B.id ? <section className="band"><Compare a={A} b={B} />
        <div className="fields"><label>Levo<select id="slika-a" value={A.id} onChange={(e) => setA(e.target.value)}>{photos.map(opt)}</select></label><label>Desno<select id="slika-b" value={B.id} onChange={(e) => setB(e.target.value)}>{photos.map(opt)}</select></label></div>
        <button className="btn" onClick={() => void poster(A, B, active(run!.challenge).map((e) => `${num(run!.state.ex[e].done)} ${exWord(e, run!.state.ex[e].done)}`)).then((x) => saveOut(x, 'Perun-pred-in-po.jpg'))}>Shrani primerjavo kot sliko</button></section>
        : <section className="band"><p className="muted">Ko imaš dve sliki, ju tukaj primerjaš z drsnikom. Slike ostanejo samo v tem telefonu.</p></section>}
      {STAGES.map(([k, l, how]) => { const own = photos.filter((p) => p.stage === k); return <section key={k} className={`band stage ${k === next ? 'next' : ''}`}>
        <div className="head"><h2>{l}</h2>{own.length > 0 && <p>{own.length}</p>}</div>{!own.length && <p className="muted">{how}</p>}
        <div className="shots">{own.map((p) => <button key={p.id} onClick={() => setView(p.id)} aria-label={`Odpri sliko: ${formatDate(p.date)}`}><img src={p.url} alt="" /><span>{short(p.date)}</span></button>)}</div>
        <div className="row"><button className={`btn ${k === next ? 'primary' : ''}`} onClick={() => setCam(k)}><Icon d={ICONS.camera} />Slikaj</button><button className="btn" onClick={() => { want.current = k; file.current!.click() }}>Iz galerije</button></div></section> })}
      {err && <p className="problem band" role="alert">{err}</p>}
      <input ref={file} id="slika-datoteka" className="sr" type="file" accept="image/*" multiple tabIndex={-1} aria-label="Izberi sliko iz galerije" onChange={(e) => void take(e.target.files)} />
      {cam && <PhotoCamera stage={cam} date={now} ghost={cam === 'before' ? undefined : first?.url} onClose={() => setCam(null)} />}
      {cur && <Zoom p={cur} onClose={() => setView(null)} />}
    </>
  )
}
function Zoom({ p, onClose }: { p: Shot; onClose: () => void }) {
  const [sure, setSure] = useState(false)
  return <Dialog className="photo-view" label={`${NAME[p.stage]}, ${formatDate(p.date)}`} onClose={onClose}><img src={p.url} alt={`${NAME[p.stage]}, ${formatDate(p.date)}`} />
    <div className="cam-top"><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button><p>{NAME[p.stage]}, {formatDate(p.date)}</p></div>
    <div className="cam-foot">{sure ? <><button className="btn danger" onClick={() => { void removePhoto(p.id); onClose() }}>Izbriši za vedno</button><button className="btn" onClick={() => setSure(false)}>Obdrži</button></> : <><button className="btn" onClick={() => void saveOut(new Blob([p.data], { type: p.type }), `Perun-${p.date}.jpg`)}>Shrani v telefon</button><button className="btn" onClick={() => setSure(true)}>Izbriši</button></>}</div></Dialog>
}
function Compare({ a, b }: { a: Shot; b: Shot }) {
  const [v, setV] = useState(50)
  return <div className="compare"><img src={b.url} alt={`${NAME[b.stage]}, ${formatDate(b.date)}`} /><img src={a.url} alt={`${NAME[a.stage]}, ${formatDate(a.date)}`} style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }} /><i style={{ left: `${v}%` }}><Icon d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></i>
    <span>{NAME[a.stage]} {short(a.date)}</span><span>{NAME[b.stage]} {short(b.date)}</span><input id="primerjava" type="range" min={0} max={100} value={v} aria-label="Premakni ločnico med slikama" onChange={(e) => setV(+e.target.value)} /></div>
}
/** Slika za shranjevanje ali deljenje: levo prej, desno pozneje, spodaj opravljeno. */
async function poster(a: Shot, b: Shot, lines: string[]): Promise<Blob> {
  const W = 1200, H = 1500, P = 1180, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = W; c.height = H
  g.fillStyle = '#0f1012'; g.fillRect(0, 0, W, H)
  await Promise.all([document.fonts.load('80px Forum', 'PERUN'), document.fonts.load('34px Barlow', 'Pred')]).catch(() => {})
  for (const [i, s] of [a, b].entries()) { const im = new Image(); im.src = s.url; await im.decode(); const w = W / 2 - 3, k = Math.max(w / im.naturalWidth, P / im.naturalHeight), sw = w / k, sh = P / k; g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, i * (W / 2 + 3), 0, w, P); g.fillStyle = '#0f1012cc'; g.fillRect(i * (W / 2 + 3), P - 70, w, 70); g.fillStyle = '#fff'; g.font = '34px Barlow, sans-serif'; g.fillText(`${NAME[s.stage]}, ${formatDate(s.date)}`, i * (W / 2 + 3) + 30, P - 24) }
  for (const [f, x, y, w] of [['znak', 44, P + 42, 186], ['napis', 262, P + 108, 340]] as const) { const im = new Image(); im.src = `art/${f}.webp`; await im.decode(); g.drawImage(im, x, y, w, (w * im.naturalHeight) / im.naturalWidth) } g.font = '50px Forum, serif'; g.textAlign = 'right'; lines.forEach((l, i) => { g.fillStyle = l.includes('po') && i ? '#a9c4ea' : '#e7bd66'; g.fillText(l, W - 44, P + 118 + i * 70) })
  return new Promise((ok) => c.toBlob((x) => ok(x!), 'image/jpeg', 0.92))
}
