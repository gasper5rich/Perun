import { installed, isApple } from './net'

/**
 * Znana napaka iOS (WebKit 313800): nameščena aplikacija dobi za višino vrstice stanja prenizko okno, zato pod spodnjo navigacijo ostane prazen pas.
 * Najprej poskusimo okno znova izmeriti; če pas ostane, ga navigacija porabi za svoj spodnji varni rob in se zlije z njim.
 */
export function fitScreen() {
  if (!installed() || !isApple()) return
  const root = document.documentElement
  const missing = () => (innerHeight > innerWidth ? Math.round(screen.height - innerHeight) : 0), stuck = () => missing() > 4 && missing() < 110
  const mark = () => { root.classList.toggle('gap', stuck()); root.classList.add('ios') }
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')
  const heal = () => {
    if (stuck() && !typing() && !document.querySelector('dialog[open]')) { const y = scrollY; document.body.style.display = 'none'; void document.body.offsetHeight; document.body.style.display = ''; scrollTo(0, y) }
    mark(); setTimeout(mark, 350)
  }
  mark(); setTimeout(heal, 600)
  addEventListener('resize', mark); addEventListener('pageshow', () => setTimeout(heal, 300))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(heal, 300) })
  // tipkovnica okno skrajša in ga po zaprtju ne vrne
  document.addEventListener('focusout', () => setTimeout(() => { if (!document.querySelector('dialog[open]')) heal(); else mark() }, 180))
}
