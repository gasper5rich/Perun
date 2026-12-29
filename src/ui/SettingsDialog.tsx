import { useState } from 'react'
import { useStore } from '../storage/store'
import { exportData } from '../storage/transfer'
import { ChallengeForm } from './ChallengeForm'
import { Dialog, Icon, ICONS } from './parts'

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { data, saveConfig, restore } = useStore()
  const [mode, setMode] = useState<'' | 'out' | 'in'>(''), [paste, setPaste] = useState(''), [msg, setMsg] = useState('')
  const copy = async () => { try { await navigator.clipboard.writeText(exportData(data)); setMsg('Kopija je v odložišču. Prilepi jo v Beležke.') } catch { setMode('out'); setMsg('Označi besedilo in ga kopiraj.') } }
  return (
    <Dialog className="sheet" label="Nastavitve" onClose={onClose}>
      <div className="body"><header><h2>Izziv</h2><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header><p className="muted">Zabeležene serije ob spremembi ostanejo, načrt se preračuna.</p></div>
      <ChallengeForm value={data.config.challenge} button="Shrani izziv" onSave={async (challenge) => { if (await saveConfig({ challenge, catchUp: null })) onClose() }} />
      <div className="body"><h2>Varnostna kopija</h2><p className="muted">Podatki so samo v tej napravi.</p>
        <div className="row"><button className="btn" onClick={() => void copy()}>Kopiraj podatke</button><button className="btn" onClick={() => { setMode(mode === 'in' ? '' : 'in'); setMsg('') }}>Obnovi iz kopije</button></div>
        {mode === 'out' && <textarea id="k-ven" aria-label="Varnostna kopija" readOnly value={exportData(data)} onFocus={(e) => e.target.select()} />}
        {mode === 'in' && <><textarea id="k-noter" aria-label="Prilepi varnostno kopijo" value={paste} onChange={(e) => setPaste(e.target.value)} /><button className="btn primary" disabled={!paste.trim()} onClick={async () => { if (await restore(paste)) { setPaste(''); setMode(''); setMsg('Podatki so obnovljeni.') } }}>Obnovi</button></>}
        {msg && <p role="status">{msg}</p>}</div>
    </Dialog>
  )
}
