import { arrive, clamp, duration, ease } from '../timeline'
import type { Style } from '../styles'
import { countLabel, type Story } from '../compose'

export type Pen = CanvasRenderingContext2D
export type Color = string | CanvasGradient
export type Shot = ReturnType<typeof shot>
export type Art = (c: Pen, story: Story) => (shot: Shot) => void
export const tau = 2 * Math.PI
export const fract = (x: number) => x - Math.floor(x)
export const noise = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453)

export function shot(t: number, bpm: number) {
  const beat = (t * bpm) / 60
  const cuts =
    bpm === 160
      ? [0, 7, 16, 24, 31, 40]
      : bpm === 96
        ? [0, 4, 9, 14, 19, 24]
        : [0, 6, 12, 19, 25, 32]
  const scene = cuts.findLastIndex((v) => v <= beat)
  const since = ((beat - cuts[scene]!) * 60) / bpm
  const remaining = ((cuts[scene + 1]! - beat) * 60) / bpm
  const pulse = (1 - fract(beat)) ** 4
  return {
    t,
    beat,
    scene,
    since,
    remaining,
    pulse,
    enter: arrive(since, 0, 0.48),
    exit: scene === 4 ? 0 : 1 - ease(remaining, 0, 0.2),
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
export function halo(c: Pen, x: number, y: number, r: number, color: string) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = gradient
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
export function type(
  c: Pen,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'center',
  tracking = -0.044,
) {
  c.font =
    (font === 'StoryMono' ? 500 : font === 'StoryPixel' ? 400 : 700) + ' ' + size + 'px ' + font
  c.letterSpacing = size * tracking + 'px'
  c.textAlign = align
  const ratio = maxWidth / c.measureText(text).width
  if (ratio < 1) {
    size = Math.floor(size * ratio)
    c.font =
      (font === 'StoryMono' ? 500 : font === 'StoryPixel' ? 400 : 700) + ' ' + size + 'px ' + font
    c.letterSpacing = size * tracking + 'px'
  }
  c.fillStyle = color
  c.fillText(text, x, y)
}

export function captions(c: Pen, story: Story, style: Style, s: Shot, ink: string, accent: string) {
  const { scene, since, exit, t } = s
  const { summary, run, highlights, focus } = story
  const game = style.id === 'arcade',
    race = style.id === 'rally',
    record = style.id === 'vinyl'
  const loud = race || game || record
  const left = record || race
  const x = left ? 108 : 540
  const font = style.typeface
  const align = left ? 'left' : 'center'
  const track = game ? -0.04 : loud ? -0.018 : -0.052
  const header = game ? 'StoryPixel' : 'StoryMono'
  const size = game ? 38 : 37
  type(c, 'GITHUB  /  ' + story.year, 108, 263, 360, size, header, ink, 'left', game ? -0.05 : 0.03)
  type(c, story.dateRange, 972, 263, 470, size, header, ink, 'right', game ? -0.05 : 0)
  c.fillStyle = ink + '44'
  c.fillRect(108, 307, 864, game ? 7 : 3)
  c.fillStyle = accent
  c.fillRect(108, 307, (864 * t) / duration, game ? 7 : 4)

  function line(text: string, y: number, sz: number, color = ink, delay = 0, small = false) {
    const appear = scene === 0 && delay === 0 ? 1 : arrive(since, delay, delay + 0.38)
    layer(c, appear * (1 - exit), () => {
      const off = 1 - appear
      c.translate(
        x - (race ? off * 350 : 0),
        y + (game ? Math.round(off * 4) * 9 : off * 45) - 46 * exit,
      )
      if (race) c.transform(1, 0, -0.17, 1, 0, 0)
      if (game && !small) {
        c.shadowColor = '#7d1a9a'
        c.shadowOffsetY = Math.min(14, sz * 0.082)
      }
      const body = small && game ? 'StoryInter' : font
      type(
        c,
        loud && !small ? text.toUpperCase() : text,
        0,
        0,
        race ? 835 : 864,
        sz,
        body,
        color,
        align,
        small ? -0.024 : track,
      )
    })
  }
  switch (scene) {
    case 0:
      line(style.lead, 527, game ? 131 : 167)
      line('One day I worked', 675, 93, accent, 0.36)
      line('on software.', 785, 93, accent, 0.49)
      break
    case 1: {
      const value = Math.max(1, Math.round(summary.active * arrive(since, 0.025, 1.65)))
      line(countLabel(value, 'day'), 602, game ? 145 : 207, accent)
      line('out of ' + story.days.length + ' ' + story.period + '.', 742, 80, ink, 0.26, true)
      break
    }
    case 2:
      line(story.highlightLabel, 463, 67, ink, 0, true)
      highlights.forEach((h, i) =>
        line(h.title, highlights.length === 1 ? 683 : 617 + i * 144, 125, accent, 0.16 + i * 0.43),
      )
      break
    case 3:
      if (focus === 'streak') {
        line(countLabel(run.length, 'day'), 548, 177, accent)
        line('in a row.', 675, 103, ink, 0.12)
        line(
          (story.ongoing ? 'Still going. ' : 'My longest streak. ') + story.runRange,
          781,
          56,
          ink,
          0.44,
          true,
        )
      } else if (focus === 'busiest') {
        line('My busiest day', 526, 112)
        line(countLabel(run[0]!.count, 'contribution'), 669, 109, accent, 0.16)
        line(story.runRange, 772, 65, ink, 0.35, true)
      } else {
        line('Every streak', 557, 117)
        line('starts with one.', 702, 103, accent, 0.19)
      }
      break
    case 4: {
      const value = Math.round(summary.total * arrive(since, 0, 1.28))
      const digits = value.toLocaleString('en-US')
      if (digits.length > 12) {
        const i = digits.lastIndexOf(',', digits.length / 2 + 2) + 1
        line(digits.slice(0, i), 465, 134, accent)
        line(digits.slice(i), 591, 134, accent)
      } else line(digits, 594, game ? 224 : 277, accent)
      line(
        summary.total === 1 ? 'GitHub contribution.' : 'GitHub contributions.',
        702,
        75,
        ink,
        0.16,
        true,
      )
      line(focus === 'first' ? 'Just getting started.' : 'What a year.', 812, 88, ink, 1.17)
      break
    }
  }
}
