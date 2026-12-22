import { useState } from 'react'
import { RARITY } from '../data/achievements'
import { CATEGORY, entityById } from '../data/entities'
import { formatDate } from '../domain/dates'
import { num } from '../domain/labels'
import type { AchievementView, Category, Rarity } from '../domain/types'
import { useStore } from '../storage/store'
import { Bar, Logo, RarityMark } from '../ui/parts'

export const when = (iso: string) => new Date(iso).toLocaleDateString('sl-SI', { day: 'numeric', month: 'long', year: 'numeric' })
export function Card({ a, replay }: { a: AchievementView; replay?: () => void }) {
  const e = entityById.get(a.entityId)!
  return (
    <article className={`card ${a.isUnlocked ? 'open' : 'shut'} ${a.rarity}`}>
      <a className="card-logo" href={`#codex-${e.id}`} aria-label={`${e.name} v knjižnici`}><Logo e={e} locked={!a.isUnlocked} /></a>
      <div className="card-text">
        <h3><a href={`#codex-${e.id}`}>{a.name}</a></h3>
        <p>{a.isUnlocked ? a.message : a.description}</p>
        {a.isUnlocked ? <p className="date">Odklenjeno {when(a.unlockedAt!)}</p>
          : <div className="prog"><Bar v={a.ratio} label={`Napredek: ${a.name}`} /><span>{num(a.current, 1)} / {num(a.targetValue)}</span></div>}
        <div className="card-foot"><RarityMark r={a.rarity} />{a.isUnlocked && replay ? <button className="link" onClick={replay}>Predvajaj znova</button> : <a className="link" href={`#codex-${e.id}`}>{e.name}</a>}</div>
      </div>
    </article>
  )
}
export function Achievements() {
  const { achievements, celebrate } = useStore()
  const [rarity, setRarity] = useState<Rarity | ''>('')
  const [state, setState] = useState<'' | 'open' | 'shut'>('')
  const open = achievements.filter((a) => a.isUnlocked)
  const last = [...open].sort((a, b) => b.unlockedAt!.localeCompare(a.unlockedAt!))[0]
  const show = achievements.filter((a) => (!rarity || a.rarity === rarity) && (!state || a.isUnlocked === (state === 'open')))
  return (
    <>
      <section className="band title">
        <h1>Kronike moči</h1>
        <p className="big"><b>{open.length}</b> od {achievements.length} dosežkov</p>
        <p className="muted">{last ? `Zadnji: ${last.name}, ${formatDate(last.unlockedAt!.slice(0, 10), { day: 'numeric', month: 'long' })}.` : 'Prvi dosežek te čaka po prvem treningu.'} Kar odkleneš, ostane v zbirki za vedno.</p>
        <div className="filters">
          <label>Redkost<select id="f-redkost" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}><option value="">Vse</option>{(Object.keys(RARITY) as Rarity[]).map((r) => <option key={r} value={r}>{RARITY[r].numeral}. {RARITY[r].label}</option>)}</select></label>
          <label>Stanje<select id="f-stanje" value={state} onChange={(e) => setState(e.target.value as typeof state)}><option value="">Vsi</option><option value="open">Odklenjeni</option><option value="shut">Zaklenjeni</option></select></label>
        </div>
      </section>
      {(Object.keys(CATEGORY) as Category[]).map((c) => {
        const list = show.filter((a) => a.collection === c), of = achievements.filter((a) => a.collection === c)
        return list.length ? (
          <section key={c} className={`band coll coll-${c}`}>
            <div className="head"><h2>{CATEGORY[c].label}</h2><p>{of.filter((a) => a.isUnlocked).length} od {of.length}</p></div>
            <div className="cards">{list.map((a) => <Card key={a.id} a={a} replay={() => celebrate(a.id)} />)}</div>
          </section>
        ) : null
      })}
      {!show.length && <section className="band"><p className="muted">S temi filtri ni dosežkov.</p></section>}
      <section className="band"><p className="muted">Redkost je igralna kategorija aplikacije in nima zveze z zgodovinskim pomenom.</p></section>
    </>
  )
}
