import { useEffect, useRef, useState } from 'react'
import { VARIANTS } from '../domain/labels'
import { Dialog, Icon, ICONS } from './parts'

/** Slika, ime za sliko in kratka navodila za vsako vajo. */
export const MOVES: Record<string, { file: string; how: string[] }> = {
  classic: { file: 'klasicne', how: ['Dlani so v širini ramen, telo je v ravni črti.'] },
  neutral: { file: 'rocaji', how: ['Dlani gledata druga proti drugi, zapestja ostanejo ravna.'] },
  wide: { file: 'siroke', how: ['Dlani so precej širše od ramen, komolci gredo navzven.'] },
  narrow: { file: 'ozje', how: ['Dlani so ožje od ramen, komolci drsijo ob telesu.'] },
  diamond: { file: 'diamantne', how: ['Palca in kazalca se stikajo v obliki diamanta, dlani so pod prsmi.'] },
  feet: { file: 'dvignjene', how: ['Noge so na klopi, zato je več teže na rokah.'] },
  halo: { file: 'krozenje', how: ['Utež obrni narobe in jo primi za stranici ročaja.', 'Počasi jo pelji okoli glave, trup miruje.', 'Naredi vse ponovitve v eno smer, nato v drugo.'] },
  row: { file: 'veslanje', how: ['Z eno roko se opri na klop, hrbet naj bo raven.', 'Komolec potegni ob telesu proti boku.', 'Utež počasi spusti do iztegnjene roke.'] },
  swing: { file: 'zamahi', how: ['Boke potisni nazaj, utež gre med noge.', 'Boke hitro iztegni, da utež zaniha do višine prsi.', 'Roke utež samo držijo, hrbet ostane raven.'] },
  carry: { file: 'hoja', how: ['V vsako roko vzemi eno utež.', 'Ramena potisni nazaj in dol, glej naprej.', 'Hodi s kratkimi, mirnimi koraki.'] },
}
const kb = (id: string) => ['halo', 'row', 'swing', 'carry'].includes(id)
/** Gibljiva slika; kdor ima v telefonu izklopljeno gibanje, vidi mirujočo. */
export function Move({ id, play = true }: { id: string; play?: boolean }) {
  const f = `art/vaje/${MOVES[id].file}`, [w, h] = kb(id) ? [440, 495] : [600, 400]
  return <picture>{play && <source media="(prefers-reduced-motion:reduce)" srcSet={`${f}.webp`} />}<img src={play ? `${f}-gib.webp` : `${f}.webp`} width={w} height={h} alt="" /></picture>
}
export function MoveSheet({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  return <Dialog className="sheet move-sheet" label={name} onClose={onClose}><div className={`move-big ${kb(id) ? 'tall' : ''}`}><Move id={id} /></div><div className="body">
    <header><h2>{name}</h2><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
    {!kb(id) && <figure><img src={`art/vaje/${MOVES[id].file}-roke.webp`} width={520} height={260} alt="Položaj dlani od zgoraj" /><figcaption>Dlani od zgoraj</figcaption></figure>}
    {MOVES[id].how.length > 1 ? <ol className="how">{MOVES[id].how.map((t) => <li key={t}>{t}</li>)}</ol> : <p>{MOVES[id].how[0]}</p>}
  </div></Dialog>
}
/** Izbira različice sklec s slikami; izbrana se premika. */
export function PushupPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const strip = useRef<HTMLDivElement>(null), [big, setBig] = useState(false), name = VARIANTS.pushups.find((x) => x[0] === value)?.[1] ?? ''
  // v odprtem oknu je širina znana šele po izrisu
  useEffect(() => { const id = requestAnimationFrame(() => { const s = strip.current, c = s?.querySelector<HTMLElement>('[aria-pressed=true]'); if (s && c) s.scrollLeft = c.offsetLeft - (s.clientWidth - c.offsetWidth) / 2 }); return () => cancelAnimationFrame(id) }, [value])
  return <div className="picker"><div className="moves" ref={strip} role="group" aria-label="Različica sklec">{VARIANTS.pushups.map(([k, l]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>
    <Move id={k} play={k === value} /><img className="hands" src={`art/vaje/${MOVES[k].file}-roke.webp`} width={520} height={260} alt="" /><span>{l}</span></button>)}</div>
    <p className="move-how"><span>{MOVES[value]?.how[0]}</span><button type="button" className="link" onClick={() => setBig(true)}>Povečaj</button></p>
    {big && <MoveSheet id={value} name={`${name} sklece`.replace('Ročaji sklece', 'Sklece na ročajih').replace('Dvignjene noge sklece', 'Sklece z dvignjenimi nogami')} onClose={() => setBig(false)} />}</div>
}
