import { useEffect, useRef, useState } from 'react'
import { Beeper } from '../counting/session'
import type { Stage } from '../domain/types'
import { addPhoto } from '../storage/photos'
import { Dialog, Icon, ICONS, Seg } from './parts'

/** Kamera s prosojno prejšnjo sliko, da je drža vsakič enaka, in s samosprožilcem. */
export function PhotoCamera({ stage, date, ghost, onClose }: { stage: Stage; date: string; ghost?: string; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null), beep = useRef(new Beeper()), [facing, setFacing] = useState<'user' | 'environment'>('user'), [delay, setDelay] = useState<'0' | '5' | '10'>('5')
  const [left, setLeft] = useState(0), [bad, setBad] = useState(false), [show, setShow] = useState(true), [ready, setReady] = useState(false), [busy, setBusy] = useState(false)
  useEffect(() => {
    let off = false, stream: MediaStream | null = null
    setReady(false)
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } } })
        if (off) return stream.getTracks().forEach((t) => t.stop())
        video.current!.srcObject = stream; await video.current!.play(); setReady(true)
      } catch { if (!off) setBad(true) }
    })()
    return () => { off = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [facing])
  useEffect(() => () => beep.current.close(), [])
  const snap = async () => { setBusy(true); try { await addPhoto(video.current!, stage, date); beep.current.play('end'); onClose() } catch { setBad(true); setBusy(false) } }
  useEffect(() => { if (!left) return; const id = setTimeout(() => { if (left === 1) void snap(); else beep.current.play('tick'); setLeft(left - 1) }, 1000); return () => clearTimeout(id) }, [left]) // eslint-disable-line
  const fire = () => { beep.current.unlock(); if (delay === '0') void snap(); else setLeft(+delay) }
  return (
    <Dialog className="photo-cam" label="Fotografiraj" onClose={onClose}>
      <video ref={video} className={facing === 'user' ? 'mirror' : ''} playsInline muted />
      {ghost && show && <img className={`ghost ${facing === 'user' ? 'mirror' : ''}`} src={ghost} alt="" />}
      {left > 0 && <p className="count-down" key={left}>{left}</p>}
      <div className="cam-top"><button className="round" aria-label="Zapri" onClick={onClose}><Icon d={ICONS.close} /></button>{ghost && <button className="btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Skrij obris' : 'Pokaži obris'}</button>}</div>
      {bad ? <p className="cam-bad" role="alert">Kamera tu ni na voljo. Zapri in izberi sliko iz galerije.</p> : <div className="cam-foot"><Seg label="Samosprožilec" value={delay} onChange={setDelay} options={[['0', 'Takoj'], ['5', '5 s'], ['10', '10 s']]} /><button className="shutter" aria-label="Slikaj" disabled={!ready || left > 0 || busy} onClick={fire} /><button className="btn" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>Obrni</button></div>}
    </Dialog>
  )
}
