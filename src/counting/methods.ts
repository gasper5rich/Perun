import type { Exercise } from '../domain/types'
import { BodyPushSignal, BodySquatSignal, FacePushSignal, FaceSquatSignal, TiltSignal } from './signals'

export type Countable = Extract<Exercise, 'pushups' | 'squats'>
export type MethodId = 'face' | 'body' | 'touch' | 'tilt'
export interface Method {
  id: MethodId
  title: string
  how: string
  setup: string[]
  /** kaj povedati, kadar gibanja še ne vidimo */
  search: string
  needs: 'camera' | 'motion' | 'none'
}
/** Vsi načini štetja na enem mestu; zaslon jih samo izriše. */
export const METHODS: Record<Countable, Method[]> = {
  pushups: [
    { id: 'face', title: 'Z obrazom', needs: 'camera', how: 'Telefon leži pod obrazom. Ko se mu približaš in dvigneš, je skleca prešteta.', setup: ['Položi telefon na tla z zaslonom navzgor, pod obraz.', 'Postavi se v zgornji položaj in glej proti telefonu.', 'Ko zaslišiš pisk, začni.'], search: 'Glej proti telefonu z iztegnjenimi rokami.' },
    { id: 'body', title: 'S celim telesom', needs: 'camera', how: 'Kamera spremlja kot v komolcih in šteje samo dovolj globoke sklece.', setup: ['Prisloni telefon ob steno ali steklenico, dva do tri metre stran.', 'Obrni se bočno, da se vidijo glava, roke in boki.', 'Ko zaslišiš pisk, začni.'], search: 'Pokaži se kameri v zgornjem položaju, najbolje bočno.' },
    { id: 'touch', title: 'Z dotikom', needs: 'none', how: 'Brez kamere. Spodaj se z nosom ali brado dotakneš zaslona.', setup: ['Položi telefon na tla pod obraz.', 'Pri vsaki skleci se spodaj dotakni zaslona.'], search: 'Dotakni se zaslona, ko si spodaj.' },
  ],
  squats: [
    { id: 'face', title: 'Z obrazom', needs: 'camera', how: 'Telefon stoji pred tabo. Počep je preštet, ko se obraz spusti in vrne.', setup: ['Postavi telefon pokonci v višino prsi, meter do dva stran.', 'Stoj vzravnano in glej proti telefonu.', 'Ko zaslišiš pisk, začni.'], search: 'Stoj vzravnano in glej proti telefonu.' },
    { id: 'body', title: 'S celim telesom', needs: 'camera', how: 'Kamera spremlja kolena in boke, od spredaj ali s strani.', setup: ['Prisloni telefon nizko, dva do tri metre stran.', 'Na sliki naj bo vse telo, tudi stopala.', 'Ko zaslišiš pisk, začni.'], search: 'Stopi nazaj, da se vidi vse telo do stopal.' },
    { id: 'tilt', title: 'Telefon v žepu', needs: 'motion', how: 'Brez kamere. Senzor zazna, kdaj se stegno spusti proti vodoravni legi.', setup: ['Pritisni Začni in daj telefon v sprednji žep hlač.', 'Stoj pri miru do piska, zaslon naj ostane prižgan.', 'Po seriji počakaj, da se štetje samo ustavi.'], search: 'Daj telefon v žep in stoj pri miru.' },
  ],
}
export const signalFor = (e: Countable, m: MethodId): { push(x: never, t: number): number | null } =>
  m === 'tilt' ? new TiltSignal() : m === 'face' ? (e === 'pushups' ? new FacePushSignal() : new FaceSquatSignal()) : e === 'pushups' ? new BodyPushSignal() : new BodySquatSignal()
