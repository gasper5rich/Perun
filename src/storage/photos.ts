import { useSyncExternalStore } from 'react'
import type { Photo, Stage } from '../domain/types'
import { openDatabase } from './db'

/** Slike so ločene od ostalih podatkov, ker so velike. Ostanejo samo v tej napravi. */
export interface Shot extends Photo { url: string }
let list: Shot[] | null = null
const subs = new Set<() => void>(), set = (l: Shot[]) => { list = l.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)); subs.forEach((f) => f()) }
const shot = (p: Photo): Shot => ({ ...p, url: URL.createObjectURL(new Blob([p.data], { type: p.type })) })
let started = false
const load = async () => { try { const db = await openDatabase(); set(((await db.getAll('photos')) as Photo[]).map(shot)); db.close() } catch { set([]) } }
const EMPTY: Shot[] = []
export const usePhotos = () => useSyncExternalStore((f) => { subs.add(f); if (!started) { started = true; void load() } return () => subs.delete(f) }, () => list ?? EMPTY)
export const photosReady = () => list !== null

/** Zmanjša sliko na največ 1600 točk, da jih gre v telefon veliko. */
async function shrink(src: Blob | HTMLVideoElement): Promise<Blob> {
  let el: HTMLImageElement | HTMLVideoElement, w: number, h: number, url = ''
  if (src instanceof HTMLVideoElement) { el = src; w = src.videoWidth; h = src.videoHeight }
  else { url = URL.createObjectURL(src); const i = new Image(); i.src = url; await i.decode(); el = i; w = i.naturalWidth; h = i.naturalHeight }
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k)
  c.getContext('2d')!.drawImage(el, 0, 0, c.width, c.height)
  if (url) URL.revokeObjectURL(url)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('slika'))), 'image/jpeg', 0.88))
}
export async function addPhoto(src: Blob | HTMLVideoElement, stage: Stage, date: string) {
  const b = await shrink(src), p: Photo = { id: crypto.randomUUID?.() ?? String(Date.now()), date, createdAt: new Date().toISOString(), stage, data: await b.arrayBuffer(), type: b.type }
  const db = await openDatabase(); await db.put('photos', p); db.close()
  void navigator.storage?.persist?.().catch(() => {})
  set([...(list ?? []), shot(p)])
}
export async function removePhoto(id: string) {
  const db = await openDatabase(); await db.delete('photos', id); db.close()
  const old = list?.find((p) => p.id === id); if (old) URL.revokeObjectURL(old.url)
  set((list ?? []).filter((p) => p.id !== id))
}
/** Na telefonu odpre meni za deljenje (tam je tudi »Shrani sliko«), drugje jo prenese. */
export async function saveOut(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch { /* preklicano */ } return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
