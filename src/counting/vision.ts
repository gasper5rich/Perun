import type { FaceDetector, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Body, FaceBox } from './signals'

/** Modela in izvajalno okolje so del aplikacije; slika nikoli ne zapusti naprave. */
const at = (f: string) => new URL(`vision/${f}`, document.baseURI).href
const files = () => ({ wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') })
export type Frame = HTMLVideoElement | HTMLCanvasElement
const dims = (f: Frame) => (f instanceof HTMLVideoElement ? [f.videoWidth, f.videoHeight] : [f.width, f.height])

export interface Finder<T> { find(f: Frame, t: number): T | null; close(): void }

export async function faceFinder(): Promise<Finder<FaceBox>> {
  const v = await import('@mediapipe/tasks-vision')
  const d: FaceDetector = await v.FaceDetector.createFromOptions(files(), { baseOptions: { modelAssetPath: at('blaze_face_short_range.tflite'), delegate: 'CPU' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 })
  // telefon na tleh je lahko obrnjen kakorkoli, zato poiščemo lego, v kateri je obraz pokonci
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })!
  let turn = 0, misses = 0, seen = false
  return {
    find(f, t) {
      const [w, h] = dims(f), k = 320 / Math.max(w, h), a = Math.round(w * k), b = Math.round(h * k), side = turn % 2 === 1
      const cw = side ? b : a, ch = side ? a : b
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch }
      g.setTransform(1, 0, 0, 1, 0, 0); g.translate(cw / 2, ch / 2); g.rotate((turn * Math.PI) / 2); g.drawImage(f, -a / 2, -b / 2, a, b)
      const best = d.detectForVideo(canvas, t).detections.sort((x, y) => (y.boundingBox?.width ?? 0) - (x.boundingBox?.width ?? 0))[0]?.boundingBox
      if (!best) { if (++misses > (seen ? 75 : 4)) { turn = (turn + 1) % 4; misses = seen ? 70 : 0 } return null }
      misses = 0; seen = true
      return { size: best.height / Math.max(cw, ch), y: (best.originY + best.height / 2) / Math.max(cw, ch) }
    },
    close: () => d.close(),
  }
}
export async function bodyFinder(): Promise<Finder<Body>> {
  const v = await import('@mediapipe/tasks-vision')
  const p: PoseLandmarker = await v.PoseLandmarker.createFromOptions(files(), { baseOptions: { modelAssetPath: at('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 })
  return {
    find(f, t) { const r = p.detectForVideo(f, t), [w, h] = dims(f); return r.landmarks[0] ? { image: r.landmarks[0], world: r.worldLandmarks[0], aspect: w / h } : null },
    close: () => p.close(),
  }
}
