import { useEffect, useState, useSyncExternalStore } from 'react'
import type { MethodId } from '../counting/methods'

const sub = (f: () => void) => { addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }
export const useOnline = () => useSyncExternalStore(sub, () => navigator.onLine)

/** Isti predpomnilnik uporablja service worker (glej vite.config.ts). */
const CACHE = 'vizija-1', BASE = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm'], FACE = 'blaze_face_short_range.tflite', BODY = 'pose_landmarker_lite.task'
const at = (f: string) => new URL(`vision/${f}`, document.baseURI).href
const has = async (files: string[]) => { try { const c = await caches.open(CACHE); return (await Promise.all(files.map((f) => c.match(at(f), { ignoreVary: true })))).every(Boolean) } catch { return false } }
export const cameraFiles = (m: MethodId) => (m === 'face' ? [...BASE, FACE] : m === 'body' ? [...BASE, BODY] : [])
export const cameraReady = (m: MethodId) => has(cameraFiles(m))
/** Ali izbrani način štetja deluje tudi brez povezave; null, dokler ne vemo. */
export function useCameraReady(m: MethodId | 'all', stamp: unknown = 0) {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => { let off = false; void has(m === 'all' ? [...BASE, FACE, BODY] : cameraFiles(m)).then((x) => { if (!off) setOk(x) }); return () => { off = true } }, [m, stamp])
  return ok
}
/** Prenese vse za štetje s kamero (približno 20 MB); že shranjeno preskoči. */
export async function prepareCamera(step: (done: number, all: number) => void) {
  const c = await caches.open(CACHE), files = [...BASE, FACE, BODY]
  for (const [i, f] of files.entries()) { step(i, files.length); if (!(await c.match(at(f), { ignoreVary: true }))) { const r = await fetch(at(f)); if (!r.ok) throw new Error(String(r.status)); if (!(await c.match(at(f), { ignoreVary: true }))) await c.put(at(f), r) } }
  step(files.length, files.length)
}

interface Prompt extends Event { prompt(): Promise<void> }
let prompt: Prompt | null = null
const subs = new Set<() => void>(), set = (p: Prompt | null) => { prompt = p; subs.forEach((f) => f()) }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as Prompt) })
addEventListener('appinstalled', () => set(null))
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
export const useInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => prompt)
/** Kratek otip potrditve; iPhone ga spletnim aplikacijam ne omogoča. */
export const tap = (ms: number | number[] = 12) => { try { navigator.vibrate?.(ms) } catch { /* ni podprto */ } }
