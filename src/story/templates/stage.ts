import { arrive, clamp, ease, fps, sceneFrames, sceneSeconds } from '../timeline'

export type Pen = CanvasRenderingContext2D
export type Color = string | CanvasGradient
export type Shot = ReturnType<typeof shot>

export const tau = 2 * Math.PI
export const fract = (x: number) => x - Math.floor(x)
export const noise = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453)

// These are the cue positions in the original five-part choreography.
const cues = [0, 2.8125, 5.625, 8.90625, 11.71875, 15]
export type Cue = 0 | 1 | 2 | 3 | 4

export function shot(frame: number, bpm: number, scene: Cue) {
  const since = (frame % sceneFrames) / fps
  const beat = (frame * bpm) / (fps * 60)
  const start = cues[scene]!
  const span = cues[scene + 1]! - start
  return {
    t: start + span * (since / sceneSeconds),
    beat,
    scene,
    since,
    pulse: (1 - fract(beat)) ** 4,
    enter: arrive(since, 0, 0.52),
    exit: scene === 4 ? 0 : ease(since, sceneSeconds - 0.22, sceneSeconds + 0.04),
  }
}

export function layer(c: Pen, opacity: number, draw: () => void) {
  if (opacity <= 0) return
  c.save()
  c.globalAlpha *= clamp(opacity)
  draw()
  c.restore()
}
export function disc(c: Pen, x: number, y: number, r: number, color: Color) {
  if (r <= 0) return
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
export function stroke(c: Pen, color: Color, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
export function polygon(c: Pen, color: Color, ...coords: number[]) {
  c.beginPath()
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i]!, coords[i + 1]!)
  c.closePath()
  c.fillStyle = color
  c.fill()
}
export function mondayFirst(bins: readonly number[]) {
  return [...bins.slice(1), bins[0]!]
}
export function gridFor(before: number, after: number) {
  const n = Math.max(before, after)
  if (n === 0 || n > 400) return null
  const columns = Math.ceil(Math.sqrt(n))
  return { columns, rows: Math.ceil(n / columns) }
}
