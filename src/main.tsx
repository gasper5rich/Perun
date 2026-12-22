import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { StoreProvider } from './storage/store'
import './fonts.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><StoreProvider fallback={<p className="boot">PERUN</p>}><App /></StoreProvider></StrictMode>)
if (import.meta.env.PROD && 'serviceWorker' in navigator && self === top) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
