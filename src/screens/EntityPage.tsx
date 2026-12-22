import { useState, type ReactNode } from 'react'
import { CATEGORY, CONFIDENCE, ENTITIES, entityById } from '../data/entities'
import { SOURCES } from '../data/sources'
import type { SourceAccess } from '../domain/types'
import { useStore } from '../storage/store'
import { ConfidenceMark, Icon, ICONS, Logo, Viewer } from '../ui/parts'
import { Card } from './Achievements'

const ACCESS: Record<SourceAccess, string> = {
  read: 'Vsebina na povezavi pregledana.',
  record: 'Preverjen bibliografski zapis; celotna vsebina ni pregledana.',
  via: 'Srednjeveški vir, povzet po navedenih raziskavah.',
}
const List = ({ t, items, k }: { t: string; items: string[]; k: string }) => <div className={`facts ${k}`}><h3>{t}</h3><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
const Refs = ({ t, ids, none }: { t: string; ids: string[]; none?: string }) => (
  <><h3>{t}</h3>{ids.length ? <ul className="refs">{ids.map((i) => { const s = SOURCES[i]; return <li key={i}><p>{s.citation}</p><small>{ACCESS[s.access]}</small>{s.url && <a href={s.url} target="_blank" rel="noopener noreferrer">Odpri vir</a>}</li> })}</ul> : <p className="muted">{none}</p>}</>
)
export function EntityPage({ id, missing }: { id: string; missing: ReactNode }) {
  const { achievements, celebrate } = useStore()
  const [view, setView] = useState<'logo' | 'illustration' | null>(null)
  const e = entityById.get(id)
  if (!e) return <>{missing}</>
  const i = ENTITIES.indexOf(e), prev = ENTITIES[(i + ENTITIES.length - 1) % ENTITIES.length], next = ENTITIES[(i + 1) % ENTITIES.length]
  return (
    <article className="entity">
      <header className="entity-hero">
        <button className="art" onClick={() => setView('illustration')} aria-label="Povečaj ilustracijo"><img src={e.illustrationAsset} alt={`Ilustracija: ${e.name}`} width="1080" height="1350" /></button>
        <a className="round back" href="#knjiznica" aria-label="Nazaj v knjižnico"><Icon d={ICONS.back} /></a>
        <div className="entity-name">
          <button className="entity-logo" onClick={() => setView('logo')} aria-label="Povečaj logotip"><Logo e={e} /></button>
          <h1>{e.name}</h1><p lang="cu" className="orig">{e.originalName}</p><p className="lead">{e.shortDescription}</p>
        </div>
      </header>
      <div className="entity-cols">
        <div className="entity-main">
          <section className="story"><h2>Zgodba</h2>{e.fullDescription.map((p) => <p key={p}>{p}</p>)}<h3>Zgodovinski okvir</h3><p>{e.historicalContext}</p></section>
          <section><h2>Kaj vemo in česa ne</h2>
            <div className="verdict"><ConfidenceMark c={e.confidenceLevel} long /><p>{CONFIDENCE[e.confidenceLevel].text} {e.confidenceNote}</p></div>
            <List k="known" t="Potrjena dejstva" items={e.knownFacts} /><List k="likely" t="Verjetne interpretacije" items={e.probableInterpretations} /><List k="open" t="Odprta znanstvena vprašanja" items={e.disputedInterpretations} />
          </section>
        </div>
        <aside>
          <section className="identity"><h2>Identiteta</h2><dl>
            {([['Zbirka', CATEGORY[e.category].label], ['Vrsta', e.entityType], ['Različice imena', e.alternateNames.join(', ')], ['Izgovorjava', e.pronunciation], ['Območje', e.geographicRegion], ['Obdobje', e.historicalPeriod]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl></section>
          <section><h2>V PERUNU</h2><p>{e.modernMeaning}</p></section>
          <section className="linked"><h2>Povezani dosežki</h2>{achievements.filter((a) => e.linkedAchievements.includes(a.id)).map((a) => <Card key={a.id} a={a} replay={() => celebrate(a.id)} />)}<a className="btn small" href="#dosezki">Vsi dosežki</a></section>
        </aside>
        <section className="sources"><h2>Viri</h2>
          <Refs t="Primarni zgodovinski viri" ids={e.primarySources} /><Refs t="Sekundarne raziskave" ids={e.secondarySources} /><Refs t="Arheološki viri" ids={e.archaeologicalSources} none="Najdbe, ki bi jo lahko zanesljivo povezali s to entiteto, v tej zbirki ne navajamo." />
        </section>
        <section className="artnote"><h2>O upodobitvi</h2><p>{e.artisticInterpretationNote}</p></section>
      </div>
      <nav className="pager" aria-label="Sosednje entitete"><a href={`#codex-${prev.id}`}><Icon d={ICONS.back} />{prev.name}</a><a href={`#codex-${next.id}`}>{next.name}<Icon d={ICONS.next} /></a></nav>
      {view && <Viewer e={e} start={view} onClose={() => setView(null)} />}
    </article>
  )
}
