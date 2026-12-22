import { useState } from 'react'
import { CATEGORY, CONFIDENCE, ENTITIES } from '../data/entities'
import type { Category, Confidence, Entity } from '../domain/types'
import { useStore } from '../storage/store'
import { ConfidenceMark, Logo, Viewer } from '../ui/parts'

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const matches = (e: Entity, q: string) => !q || [e.name, e.originalName, ...e.alternateNames].some((n) => fold(n).includes(fold(q.trim())))
const useOpen = () => { const { achievements } = useStore(); return (e: Entity) => achievements.some((a) => a.main && a.entityId === e.id && a.isUnlocked) }

export function Library() {
  const [q, setQ] = useState('')
  const found = ENTITIES.filter((e) => matches(e, q))
  return (
    <>
      <section className="band title">
        <h1>The Perun Codex</h1>
        <p>Knjižnica slovanske dediščine. Vsa vsebina je odprta vsem; zaklenjeni so lahko samo dosežki.</p>
        <label className="search">Išči po imenu<input id="isci" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Triglav, Svetovid, Wolin" /></label>
      </section>
      {!q && <a className="signa-link" href="#signa"><span className="signa-row">{ENTITIES.map((e) => <Logo key={e.id} e={e} size={44} />)}</span><span><b>Signa Perun</b> Zbirka vseh 18 simbolov</span></a>}
      {(Object.keys(CATEGORY) as Category[]).map((c) => {
        const list = found.filter((e) => e.category === c)
        return list.length ? (
          <section key={c} className={`band shelf shelf-${c}`}>
            <h2>{CATEGORY[c].label}</h2><p className="muted">{CATEGORY[c].intro}</p>
            <ul>{list.map((e) => <li key={e.id}><a href={`#codex-${e.id}`}><img src={e.thumbnailAsset} alt="" loading="lazy" width="480" height="480" /><span><b>{e.name}</b><ConfidenceMark c={e.confidenceLevel} /><small>{e.shortDescription}</small></span></a></li>)}</ul>
          </section>
        ) : null
      })}
      {!found.length && <section className="band"><p>Za »{q}« ni zadetkov. Poskusi z drugo različico imena.</p></section>}
      <Legend />
    </>
  )
}
export const Legend = () => (
  <section className="band legend"><h2>Kako beremo zanesljivost</h2>
    <dl>{(Object.keys(CONFIDENCE) as Confidence[]).map((c) => <div key={c}><dt><ConfidenceMark c={c} long /></dt><dd>{CONFIDENCE[c].text}</dd></div>)}</dl>
    <p className="muted">Oznaka ne vpliva na vrednost dosežka.</p></section>
)
export function Signa() {
  const isOpen = useOpen()
  const [q, setQ] = useState(''), [cat, setCat] = useState<Category | ''>(''), [conf, setConf] = useState<Confidence | ''>(''), [st, setSt] = useState('')
  const [view, setView] = useState<Entity | null>(null)
  const list = ENTITIES.filter((e) => matches(e, q) && (!cat || e.category === cat) && (!conf || e.confidenceLevel === conf) && (!st || isOpen(e) === (st === 'open')))
  return (
    <>
      <section className="band title">
        <a className="link" href="#knjiznica">Knjižnica</a>
        <h1>Signa Perun</h1><p>Zbirka simbolov. Dotakni se logotipa za povečavo.</p>
        <label className="search">Išči po imenu<input id="isci-signa" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="filters">
          <label>Zbirka<select id="s-zbirka" value={cat} onChange={(e) => setCat(e.target.value as Category)}><option value="">Vse</option>{(Object.keys(CATEGORY) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}</select></label>
          <label>Zanesljivost<select id="s-zanesljivost" value={conf} onChange={(e) => setConf(e.target.value as Confidence)}><option value="">Vse</option>{(['A', 'B', 'C'] as const).map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Dosežek<select id="s-stanje" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Vsi</option><option value="open">Odklenjen</option><option value="shut">Zaklenjen</option></select></label>
        </div>
      </section>
      <section className="band"><ul className="signa">
        {list.map((e) => <li key={e.id}><button onClick={() => setView(e)} aria-label={`Povečaj logotip: ${e.name}`}><Logo e={e} /></button><a href={`#codex-${e.id}`}>{e.name}</a><small>{CATEGORY[e.category].label}<ConfidenceMark c={e.confidenceLevel} /></small><small>{isOpen(e) ? 'Odklenjen' : 'Zaklenjen'}</small></li>)}
      </ul>{!list.length && <p className="muted">S temi filtri ni simbolov.</p>}</section>
      {view && <Viewer e={view} start="logo" onClose={() => setView(null)} />}
    </>
  )
}
