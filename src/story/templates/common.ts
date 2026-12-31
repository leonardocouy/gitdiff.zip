import { wordmark } from '../brand'
import { palette, theme } from '../theme'
import { arrive, clamp, ease, mix } from '../timeline'
import { layer, disc, stroke, polygon, noise, fract, tau, type Shot, type Pen } from './stage'
export { arrive, clamp, ease, mix, layer, disc, stroke, polygon, noise, fract, tau, theme }
export type { Shot, Pen }
export const { sin, cos, PI, sqrt, pow, min, max, abs, floor } = Math
export const { ink, bright, mint, background, gray } = theme
export const led = '#38bf70',
  trace = palette.leaf,
  rail = '#154f36',
  glass = '#0c291e',
  shadow = '#031009'
export type Point = [number, number]
export function glow(c: Pen, x: number, y: number, r: number, tone: string, alpha = 1) {
  if (r < 0.01 || alpha < 0.001) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, tone)
  g.addColorStop(0.31, tone + '87')
  g.addColorStop(1, tone + '00')
  layer(c, alpha, () => {
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  })
}
export function line(c: Pen, color: string, width: number, ...points: number[]) {
  c.beginPath()
  c.moveTo(points[0]!, points[1]!)
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  stroke(c, color, width)
}
export function arc(
  c: Pen,
  x: number,
  y: number,
  r: number,
  start: number,
  end: number,
  color: string,
  w: number,
) {
  c.beginPath()
  c.arc(x, y, r, start, end)
  stroke(c, color, w)
}
export function ring(c: Pen, x: number, y: number, r: number, color: string, w = 1) {
  arc(c, x, y, r, 0, tau, color, w)
}
export function box(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  edge?: string,
  thick = 1,
) {
  c.beginPath()
  c.roundRect(x - w / 2, y - h / 2, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (edge) stroke(c, edge, thick)
}
export function mono(
  c: Pen,
  text: string,
  x: number,
  y: number,
  sz: number,
  color: string,
  align: CanvasTextAlign = 'center',
) {
  c.font = '500 ' + sz + 'px "IBM Plex Mono"'
  c.letterSpacing = '0px'
  c.fillStyle = color
  c.textAlign = align
  c.fillText(text, x, y)
}
export function star(c: Pen, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(r, 0)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0, 0, 0, r)
    c.rotate(PI / 2)
  }
  c.closePath()
  c.fill()
  c.restore()
}
export function frame(c: Pen) {
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalAlpha = 1
  c.lineCap = 'butt'
  c.lineJoin = 'round'
  c.fillStyle = background
  c.fillRect(0, 0, 1080, 1920)
  const g = c.createRadialGradient(540, 1340, 15, 540, 1340, 1040)
  g.addColorStop(0, '#103021')
  g.addColorStop(0.5, '#0e1e1b')
  g.addColorStop(1, background)
  c.fillStyle = g
  c.fillRect(0, 0, 1080, 1920)
  for (let y = 362; y < 1920; y += 41) {
    c.fillStyle = 'rgba(134,176,156,' + clamp((y - 342) / 5300) + ')'
    for (let x = 7; x < 1080; x += 41) c.fillRect(x, y, 2.8, 2.8)
  }
}
export function edge(c: Pen) {
  const g = c.createLinearGradient(0, 0, 0, 1920)
  g.addColorStop(0, background)
  g.addColorStop(0.165, background)
  g.addColorStop(0.3, background + 'ef')
  g.addColorStop(0.409, background + 'aa')
  g.addColorStop(0.472, background + '00')
  g.addColorStop(0.917, background + '00')
  g.addColorStop(1, background + 'bd')
  c.fillStyle = g
  c.fillRect(0, 0, 1080, 1920)
}
export function label(
  c: Pen,
  text: string,
  x: number,
  y: number,
  sz: number,
  weight: number,
  color: string,
  align: CanvasTextAlign = 'center',
  width = 864,
  space = -0.026,
) {
  function font(size: number) {
    c.font = weight + ' ' + size + 'px "Inter Tight"'
    c.letterSpacing = space * size + 'px'
    c.textAlign = align
    c.fillStyle = color
  }
  font(sz)
  const w = c.measureText(text).width
  if (w > width) {
    sz = floor((sz * width) / w)
    font(sz)
  }
  c.fillText(text, x, y)
  return sz
}
export const branch = new Path2D(import.meta.env.BRANCH_PATH)
export function header(c: Pen, progress: number, year: string, window: string) {
  wordmark(c, 92, 212, 285)
  mono(c, year + '  /  ' + window, 988, 252, year.length > 4 ? 28 : 32, gray, 'right')
  box(c, 540, 307, 896, 2, 1, theme.border)
  box(c, 92 + 448 * progress, 307, 896 * progress, 3, 1, led)
}
