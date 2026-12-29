import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { StoreProvider } from './storage/store'
import { Splash } from './ui/Logo'
import { fitScreen } from './ui/screen'
import './fonts.css'
import './styles.css'

fitScreen()
createRoot(document.getElementById('root')!).render(<StrictMode><StoreProvider fallback={<div className="boot"><img src="art/znak.webp" width={480} height={607} alt="Perun" /></div>}><App /><Splash /></StoreProvider></StrictMode>)
if (import.meta.env.PROD && 'serviceWorker' in navigator && self === top) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
  // nova različica se prikaže sama: takoj ob zagonu, sicer ko se vrneš v aplikacijo; odprtega okna nikoli ne prekine
  const had = !!navigator.serviceWorker.controller, born = Date.now(); let fresh = false
  const swap = () => { if (fresh && !document.querySelector('dialog[open]') && !(document.activeElement instanceof HTMLInputElement)) location.reload() }
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; fresh = true; if (Date.now() - born < 8000) swap() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (fresh) swap(); else void navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {}) } })
}
