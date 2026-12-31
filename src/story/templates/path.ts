import type { Story } from '../compose'
import { levels } from '../theme'
import {
  PI,
  arc,
  arrive,
  box,
  bright,
  clamp,
  cos,
  disc,
  ease,
  glow,
  ink,
  label,
  led,
  line,
  mint,
  mono,
  polygon,
  rail,
  ring,
  shadow,
  sin,
  star,
  trace,
  type Pen,
  type Shot,
} from './common'

export function streak(c: Pen, run: Story['run']) {
  const columns = Math.ceil(Math.sqrt(run.length * 1.56))
  const rows = Math.ceil(run.length / columns)
  const pitch = Math.min(172, 785 / columns, 580 / rows)
  const centers = run.map((day, i) => {
    const row = Math.floor(i / columns)
    const j = i % columns
    const column = row % 2 ? columns - 1 - j : j
    return {
      x: (column - (columns - 1) / 2) * pitch,
      y: (row - (rows - 1) / 2) * pitch,
      level: day.level,
    }
  })
  return ({ since, pulse, beat, enter }: Shot) => {
    c.translate(540, 1249 + (1 - enter) * 47)
    c.rotate(-0.064 + 0.022 * sin(since))
    glow(c, 0, 0, 640, trace, 0.45)
    const head = ease(since, 0.05, 2.05) * (centers.length - 1)
    c.lineCap = 'round'
    for (const [i, p] of centers.entries()) {
      const next = centers[i + 1]
      if (!next) break
      line(c, '#172e24', pitch * 0.26, p.x, p.y, next.x, next.y)
      const f = clamp(head - i)
      if (f > 0)
        line(c, led, pitch * 0.17, p.x, p.y, p.x + (next.x - p.x) * f, p.y + (next.y - p.y) * f)
    }
    for (const [i, p] of centers.entries()) {
      const lit = i <= head
      const scan = (beat * 0.45 - i * 0.04) % 1
      const shine = lit && (Math.abs(head - i) < 1.2 || scan > 0.87)
      const size = pitch * (0.76 + (shine ? pulse * 0.06 : 0))
      const r = size * 0.21
      box(c, p.x, p.y + size * 0.14, size, size, r, lit ? '#0d5c30' : shadow)
      box(
        c,
        p.x,
        p.y,
        size,
        size,
        r,
        lit ? (shine ? bright : levels[Math.max(2, p.level)]!) : '#163426',
        lit ? led : rail,
        1.6,
      )
      if (lit) {
        box(
          c,
          p.x,
          p.y - size * 0.07,
          size * 0.62,
          size * 0.62,
          r * 0.65,
          shine ? mint : '#69f1864d',
        )
        if (shine) glow(c, p.x, p.y, size * 1.35, mint, 0.41)
      }
    }
    const last = centers[Math.floor(head)]!
    const next = centers[Math.ceil(head)]!
    const k = head % 1
    const x = last.x * (1 - k) + next.x * k,
      y = last.y * (1 - k) + next.y * k
    const size = pitch * 0.59 + 7 * pulse
    glow(c, x, y, pitch * 2.35, bright, 0.76)
    box(c, x, y, size * 1.65, size * 1.65, size * 0.43, shadow, mint, 4)
    star(c, x, y, size * 0.74, ink)
  }
}

export function meter(c: Pen, story: Story, target: number) {
  const total = story.summary.total
  const theta = (ratio: number) => (0.77 + 1.46 * ratio) * PI
  return ({ since, pulse, enter }: Shot) => {
    c.translate(540, 1282 + 65 * (1 - enter))
    glow(c, 0, 0, 620, led, 0.32)
    disc(c, 0, 14, 369, shadow)
    disc(c, 0, 0, 363, '#12251d')
    ring(c, 0, 0, 360, trace, 5)
    disc(c, 0, 0, 329, '#081511')
    ring(c, 0, 0, 332, '#4b7557', 3)
    const reached = target / total
    const value = reached * arrive(since, 0.06, 2.12)
    c.lineCap = 'round'
    arc(c, 0, 0, 256, theta(0), theta(1), rail, 18)
    arc(c, 0, 0, 256, theta(0), theta(value), bright, 18)
    for (let i = 0; i <= 60; i++) {
      const a = theta(i / 60)
      const r = i % 5 === 0 ? 312 : 297
      line(
        c,
        i / 60 <= value ? mint : '#55846d',
        i % 5 === 0 ? 7 : 3,
        280 * cos(a),
        280 * sin(a),
        r * cos(a),
        r * sin(a),
      )
    }
    const a = theta(value)
    c.save()
    c.rotate(a)
    glow(c, 252, 0, 112, bright, 0.5 + pulse * 0.3)
    polygon(c, mint, -23, -10, 240, -3, 256, 0, 240, 3, -23, 10)
    c.restore()
    disc(c, 0, 0, 42, trace)
    disc(c, 0, 0, 29, shadow)
    disc(c, 0, 0, 13, ink)
    box(c, 0, 176, 230, 117, 22, '#08120e', rail, 4)
    label(c, Math.floor(value * 100) + '%', 0, 204, 82, 710, bright)
    mono(c, 'OF MY YEAR', 0, 289, 31, mint)
  }
}
