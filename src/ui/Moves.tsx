import { useEffect, useRef, useState } from 'react'
import { NAMES, VARIANTS } from '../domain/labels'
import type { Exercise } from '../domain/types'
import { Dialog, Icon, ICONS } from './parts'

/** Slika, ime za sliko in kratka navodila za vsako vajo. */
export const MOVES: Record<string, { file: string; how: string[] }> = {
  classic: { file: 'klasicne', how: ['Dlani so v širini ramen, telo je v ravni črti.'] },
  neutral: { file: 'rocaji', how: ['Dlani gledata druga proti drugi, zapestja ostanejo ravna.'] },
  wide: { file: 'siroke', how: ['Dlani so precej širše od ramen, komolci gredo navzven.'] },
  narrow: { file: 'ozje', how: ['Dlani so ožje od ramen, komolci drsijo ob telesu.'] },
  diamond: { file: 'diamantne', how: ['Palca in kazalca se stikajo v obliki diamanta, dlani so pod prsmi.'] },
  feet: { file: 'dvignjene', how: ['Noge so na klopi, zato je več teže na rokah.'] },
  'squats:classic': { file: 'pocep-klasicni', how: ['Stopala so v širini ramen, prsti gledajo rahlo navzven.'] },
  'squats:sumo': { file: 'pocep-siroki', how: ['Stopala so precej širše od ramen, kolena sledijo prstom.'] },
  'squats:narrow': { file: 'pocep-ozji', how: ['Stopala so skoraj skupaj, pete ostanejo na tleh.'] },
  'squats:weighted': { file: 'pocep-z-utezjo', how: ['Utež drži tik ob prsih, trup naj bo pokončen.'] },
  'squats:jump': { file: 'pocep-s-poskokom', how: ['Iz počepa odločno odskoči in mehko pristani.'] },
  halo: { file: 'krozenje', how: ['Utež obrni narobe in jo primi za stranici ročaja.', 'Počasi jo pelji okoli glave, trup miruje.', 'Naredi vse ponovitve v eno smer, nato v drugo.'] },
  row: { file: 'veslanje', how: ['Z eno roko se opri na klop, hrbet naj bo raven.', 'Komolec potegni ob telesu proti boku.', 'Utež počasi spusti do iztegnjene roke.'] },
  swing: { file: 'zamahi', how: ['Boke potisni nazaj, utež gre med noge.', 'Boke hitro iztegni, da utež zaniha do višine prsi.', 'Roke utež samo držijo, hrbet ostane raven.'] },
  carry: { file: 'hoja', how: ['V vsako roko vzemi eno utež.', 'Ramena potisni nazaj in dol, glej naprej.', 'Hodi s kratkimi, mirnimi koraki.'] },
}
/** Sklece in počepi imajo nekaj enakih oznak različic, zato imajo počepi predpono. */
export const moveId = (e: Exercise, variant: string) => (e === 'squats' ? `squats:${variant}` : variant)
const squat = (id: string) => id.startsWith('squats:'), kb = (id: string) => ['halo', 'row', 'swing', 'carry'].includes(id), tall = (id: string) => kb(id) || squat(id)
const detail = (id: string) => `art/vaje/${MOVES[id].file}-${squat(id) ? 'noge' : 'roke'}.webp`
/** Gibljiva slika; kdor ima v telefonu izklopljeno gibanje, vidi mirujočo. */
export function Move({ id, play = true }: { id: string; play?: boolean }) {
  const f = `art/vaje/${MOVES[id].file}`, [w, h] = tall(id) ? [440, 495] : [600, 400]
  return <picture>{play && <source media="(prefers-reduced-motion:reduce)" srcSet={`${f}.webp`} />}<img src={play ? `${f}-gib.webp` : `${f}.webp`} width={w} height={h} alt="" /></picture>
}
export function MoveSheet({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  return <Dialog className="sheet move-sheet" label={name} onClose={onClose}><div className={`move-big ${tall(id) ? 'tall' : ''}`}><Move id={id} /></div><div className="body">
    <header><h2>{name}</h2><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header>
    {!kb(id) && <figure><img src={detail(id)} width={520} height={260} alt={squat(id) ? 'Položaj stopal od zgoraj' : 'Položaj dlani od zgoraj'} /><figcaption>{squat(id) ? 'Stopala od zgoraj' : 'Dlani od zgoraj'}</figcaption></figure>}
    {MOVES[id].how.length > 1 ? <ol className="how">{MOVES[id].how.map((t) => <li key={t}>{t}</li>)}</ol> : <p>{MOVES[id].how[0]}</p>}
  </div></Dialog>
}
const TITLE: Record<string, string> = { neutral: 'Sklece na ročajih', feet: 'Sklece z dvignjenimi nogami', 'squats:weighted': 'Počepi z utežjo', 'squats:jump': 'Počepi s poskokom' }
/** »Diamantne sklece«, »Počepi s poskokom« … */
export const moveName = (e: Exercise, variant: string) => { const list = VARIANTS[e], v = list.find((x) => x[0] === variant) ?? list[0]; return TITLE[moveId(e, v[0])] ?? `${v[1]} ${NAMES[e].toLowerCase()}` }
/** Izbira različice s slikami; izbrana se premika. */
export function VariantPicker({ exercise: e, value: raw, onChange }: { exercise: Exercise; value: string; onChange: (id: string) => void }) {
  const list = VARIANTS[e], value = list.some((x) => x[0] === raw) ? raw : list[0][0], id = moveId(e, value), strip = useRef<HTMLDivElement>(null), [big, setBig] = useState(false), name = moveName(e, value)
  // v odprtem oknu je širina znana šele po izrisu
  useEffect(() => { const f = requestAnimationFrame(() => { const s = strip.current, c = s?.querySelector<HTMLElement>('[aria-pressed=true]'); if (s && c) s.scrollLeft = c.offsetLeft - (s.clientWidth - c.offsetWidth) / 2 }); return () => cancelAnimationFrame(f) }, [value])
  return <div className={`picker ${e}`}><div className="moves" ref={strip} role="group" aria-label={`Različica: ${NAMES[e].toLowerCase()}`}>{list.map(([k, l]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>
    <Move id={moveId(e, k)} play={k === value} /><img className="hands" src={detail(moveId(e, k))} width={520} height={260} alt="" /><span>{l}</span></button>)}</div>
    <p className="move-how"><span>{MOVES[id].how[0]}</span><button type="button" className="link" onClick={() => setBig(true)}>Povečaj</button></p>
    {big && <MoveSheet id={id} name={name} onClose={() => setBig(false)} />}</div>
}
