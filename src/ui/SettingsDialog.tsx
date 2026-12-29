import { useStore } from '../storage/store'
import { ChallengeForm } from './ChallengeForm'
import { Dialog, Icon, ICONS } from './parts'

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { data, saveConfig } = useStore()
  return (
    <Dialog className="sheet" label="Uredi izziv" onClose={onClose}>
      <div className="body"><header><h2>Uredi izziv</h2><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button></header></div>
      <ChallengeForm value={data.config.challenge} button="Shrani izziv" onSave={async (challenge) => { if (await saveConfig({ challenge, catchUp: null })) onClose() }} />
    </Dialog>
  )
}
