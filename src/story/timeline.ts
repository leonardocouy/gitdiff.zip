export const width = 1080
export const height = 1920
export const fps = 30
// One chapter spans 225 whole AAC packets at 48 kHz, with no rounding between cuts.
export const sceneFrames = 144
export const sceneSeconds = sceneFrames / fps
export const stillFrame = Math.floor(sceneFrames * 0.6)
export const maxScenes = 12
export const frames = maxScenes * sceneFrames
export const duration = frames / fps

export function movieRange(scenes: number, scene?: number) {
  if (scene === undefined) return { start: 0, frames: scenes * sceneFrames }
  if (!Number.isInteger(scene) || scene < 0 || scene >= scenes)
    throw new RangeError('Unknown scene')
  return { start: scene * sceneFrames, frames: sceneFrames }
}

export const clamp = (value: number) => Math.max(0, Math.min(1, value))
export const progress = (time: number, start: number, end: number) =>
  clamp((time - start) / (end - start))
export function ease(time: number, start: number, end: number) {
  const x = progress(time, start, end)
  return x * x * (3 - 2 * x)
}
export const arrive = (time: number, start: number, end: number) =>
  1 - (1 - progress(time, start, end)) ** 4
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
