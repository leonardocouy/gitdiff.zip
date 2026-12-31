import type { Art, Day } from '../chapters'
import { countLabel } from '../compose'
import {
  arrive,
  box,
  bright,
  disc,
  ease,
  glow,
  ink,
  label,
  layer,
  led,
  line,
  mint,
  mono,
  rail,
  shadow,
  trace,
  type Pen,
  type Shot,
} from './common'

function digit(c: Pen, value: number, step: number) {
  const axis = 184
  const face = (n: number, top: boolean, scale = 1) => {
    if (scale < 0.002) return
    c.save()
    c.scale(1, scale)
    c.beginPath()
    c.rect(-155, top ? -axis : 0, 310, axis)
    c.clip()
    const color = c.createLinearGradient(0, -axis, 0, axis)
    color.addColorStop(0, '#254533')
    color.addColorStop(0.5, '#152a21')
    color.addColorStop(0.501, '#0e1c19')
    color.addColorStop(1, '#1c362a')
    box(c, 0, 0, 298, 365, 22, color, '#387452', 3)
    label(c, String(n), 0, 116, 325, 770, top ? mint : bright, 'center', 264)
    c.restore()
  }
  const v = (value + 10 - Math.ceil(step)) % 10
  const turn = Math.cos(Math.PI * (Math.ceil(step) - step))
  box(c, 0, 6, 312, 380, 26, shadow, '#2c4339', 3)
  face((v + 1) % 10, true)
  face(v, false)
  if (turn >= 0) face(v, true, turn)
  else face((v + 1) % 10, false, -turn)
  line(c, '#071311', 9, -151, 0, 151, 0)
  for (const x of [-142, 142]) {
    box(c, x, 0, 15, 46, 4, '#14221d', '#527060', 2)
    for (const y of [-13, 13]) disc(c, x, y, 3.5, '#81b995')
  }
}

export function flipDate(c: Pen, day: Day) {
  const d = new Date(day.date)
  const stamp =
    d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) +
    ' · ' +
    d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
  const digits = String(d.getUTCDate()).padStart(2, '0')
  return ({ since, enter, pulse, beat }: Shot) => {
    c.translate(540, 1257 + 74 * (1 - enter))
    c.rotate(-0.024 * (1 - enter))
    glow(c, 0, 0, 600, led, 0.31)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const y = (j - 2) * 65
        line(c, rail, 4, side * 320, y, side * 410, y, side * 550, y + y * 0.42)
        disc(c, side * 422, y + y * 0.035, 9, trace)
      }
    }
    box(c, 0, 30, 768, 630, 62, '#070f10', rail, 4)
    box(c, 0, 10, 768, 630, 62, '#172b23', trace, 4)
    box(c, 0, -2, 760, 630, 60, '#0b1514', '#4a8060', 4)
    for (const x of [-330, 330])
      for (const y of [-264, 264]) {
        disc(c, x, y, 12, rail)
        line(c, '#528566', 3, x - 5, y + 5, x + 5, y - 5)
      }
    label(c, stamp, 0, -235, 47, 610, ink, 'center', 590, -0.025)
    for (const [i, number] of digits.split('').entries()) {
      c.save()
      c.translate((i - 0.5) * 330, 0)
      digit(c, Number(number), (i ? 6 : 3) * (1 - ease(since, 0.04 + i * 0.12, 0.78 + i * 0.24)))
      c.restore()
    }
    layer(c, arrive(since, 0.55, 1.1), () => {
      const word = countLabel(day.count, 'contribution')
      const size = label(c, word, 14, 266, 49, 675, bright, 'center', 480)
      const x = -Math.min(240, c.measureText(word).width / 2) - 19
      glow(c, x, 249, 44, led, 0.45 + pulse * 0.45)
      disc(c, x, 249, Math.min(11, size * 0.25) + pulse * 2, bright)
    })
    for (let i = 0; i < 7; i++)
      box(c, (i - 3) * 31, 304, 20, 5, 2, i === Math.floor(beat) % 7 ? bright : trace)
  }
}

export function equalizer(c: Pen, { values, peak, period }: Extract<Art, { kind: 'chart' }>) {
  const names = period === 'month' ? 'JFMAMJJASOND' : 'MTWTFSS'
  const span = 824 / values.length
  const high = values[peak]!
  return ({ since, pulse, beat }: Shot) => {
    c.translate(540, 1234)
    glow(c, 0, 50, 625, trace, 0.32)
    for (let i = 0; i <= 5; i++) {
      const y = 282 - 106 * i
      line(c, '#22402e', 2, -422, y, 422, y)
      for (const x of [-427, 427]) line(c, '#5a9273', 3, x, y - 5, x, y + 5)
    }
    for (const [i, n] of values.entries()) {
      const x = (i - (values.length - 1) / 2) * span
      const win = i === peak
      const width = span * 0.73
      const rise = arrive(since, 0.052 * i, 0.96 + 0.052 * i)
      const h = (n / high) * 528 * rise
      box(c, x, 344, span * 0.86, 68, 14, win ? bright : '#13261e')
      mono(c, names[i]!, x, 359, 40, win ? shadow : '#b8d5c2')
      if (h < 0.2) continue
      if (win) glow(c, x, 282 - h, 178, bright, 0.24 + 0.17 * pulse)
      const top = 281 - h
      const color = c.createLinearGradient(0, 281, 0, top)
      color.addColorStop(0, win ? '#20893c' : '#0d4129')
      color.addColorStop(1, win ? '#75ec81' : '#289353')
      box(c, x, 281 - h / 2, width, h, 8, color)
      for (let y = 260; y > top + 5; y -= 23) line(c, shadow, 4, x - width / 2, y, x + width / 2, y)
      const shimmer = (beat * 0.22 + i * 0.071) % 1
      if (h > 24)
        layer(c, Math.sin(shimmer * Math.PI) * 0.62, () =>
          box(c, x, 270 - shimmer * (h - 22), width, 9, 2, mint),
        )
      box(c, x, top - 6, width, 7, 3, win ? ink : led)
      if (win) {
        const pointer = arrive(since, 0.83, 1.44)
        layer(c, pointer, () => {
          const y = top - 58 - 5 * pulse
          line(c, mint, 9, x - 21, y - 3, x, y + 18, x + 21, y - 3)
          line(c, mint, 9, x, y - 28, x, y + 16)
        })
      }
    }
  }
}
