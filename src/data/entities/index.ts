import type { Entity } from '../../domain/types'
import { ACHIEVEMENTS } from '../achievements'
import { pantheon } from './pantheon'
import { sanctuaries } from './sanctuaries'
import { relics } from './relics'

/** Kar vpiše avtor vsebine. Slug, poti do slik in povezave z dosežki se izpeljejo. */
export type EntityInput = Omit<Entity, 'slug' | 'logoAsset' | 'illustrationAsset' | 'thumbnailAsset' | 'linkedAchievements'>

const complete = (e: EntityInput): Entity => {
  const base = `codex/${e.category}/${e.id}`
  return {
    ...e,
    slug: e.id,
    logoAsset: `${base}-logo.svg`,
    illustrationAsset: `${base}-illustration.webp`,
    thumbnailAsset: `${base}-thumbnail.webp`,
    linkedAchievements: ACHIEVEMENTS.filter((a) => a.entityId === e.id).map((a) => a.id),
  }
}
export const ENTITIES: Entity[] = [...pantheon, ...sanctuaries, ...relics].map(complete)
export const entityById = new Map(ENTITIES.map((e) => [e.id, e]))

export const CATEGORY = {
  pantheon: { label: 'Panteon', one: 'božanstvo', intro: 'Deset imen, ki so jih zapisali kronisti, pridigarji in škofovi življenjepisci.' },
  sanctuaries: { label: 'Svetišča', one: 'svetišče', intro: 'Trije kraji ob Baltiku, kjer so stari bogovi vztrajali do 12. stoletja.' },
  relics: { label: 'Relikvije', one: 'relikvija', intro: 'Predmeti iz kronik in izkopavanj. Nekateri so izgubljeni, drugi brez imena.' },
} as const
export const CONFIDENCE = {
  A: { label: 'Dobro izpričano', text: 'Ime ali pojav je neposredno dokumentiran v zgodovinskem viru.' },
  B: { label: 'Izpričano, razlaga negotova', text: 'Ime je dokumentirano, njegova funkcija ali identifikacija pa ni dokončno znana.' },
  C: { label: 'Arheološka podlaga', text: 'Najdba obstaja, povezava z določenim božanstvom ali kultom pa ni dokazana.' },
} as const
