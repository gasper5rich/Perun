import type { Exercise } from '../domain/types'
import { BodyPushSignal, FacePushSignal, SquatSignal, TiltSignal } from './signals'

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
    { id: 'body', title: 'S kamero', needs: 'camera', how: 'Telefon stoji pred tabo. Počep je preštet, ko se spustiš in vrneš.', setup: ['Prisloni telefon pokonci, meter do tri stran.', 'Na sliki naj bo vsaj zgornji del telesa, od glave do pasu.', 'Stoj pri miru, dokler ne zaslišiš piska, nato začni.'], search: 'Stoj vzravnano in pri miru, da se vidiš od glave do pasu.' },
    { id: 'tilt', title: 'Telefon v žepu', needs: 'motion', how: 'Brez kamere. Senzor zazna, kdaj se stegno spusti proti vodoravni legi.', setup: ['Pritisni Začni in daj telefon v sprednji žep hlač.', 'Stoj pri miru do piska, zaslon naj ostane prižgan.', 'Po seriji počakaj, da se štetje samo ustavi.'], search: 'Daj telefon v žep in stoj pri miru.' },
  ],
}
export const signalFor = (e: Countable, m: MethodId): { push(x: never, t: number): number | null } =>
  m === 'tilt' ? new TiltSignal() : e === 'squats' ? new SquatSignal() : m === 'face' ? new FacePushSignal() : new BodyPushSignal()
