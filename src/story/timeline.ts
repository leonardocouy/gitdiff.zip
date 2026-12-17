export const width = 1080
export const height = 1920
export const fps = 30
export const duration = 15
export const frames = fps * duration
export const soundtrack = '/story.m4a'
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
