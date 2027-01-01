import type { Metric } from '../chapters'
import { format, type Angle } from '../angles'
import {
  arc,
  arrive,
  box,
  bright,
  cos,
  disc,
  fract,
  glow,
  ink,
  label,
  layer,
  led,
  line,
  mint,
  mono,
  noise,
  rail,
  ring,
  shadow,
  sin,
  stroke,
  trace,
  type Pen,
  type Shot,
} from './common'

function node(c: Pen, x: number, y: number) {
  disc(c, x, y, 13, shadow)
  ring(c, x, y, 11, mint, 7)
}

function icon(c: Pen, kind: string) {
  c.lineCap = 'round'
  if (kind === 'Issues opened') {
    ring(c, 0, 0, 35, mint, 7)
    disc(c, 0, 0, 11, bright)
    return
  }
  if (kind === 'Changes merged') {
    line(c, mint, 8, -24, -33, -24, 33)
    c.beginPath()
    c.moveTo(-24, -29)
    c.quadraticCurveTo(-22, 5, 25, 5)
    stroke(c, mint, 8)
    node(c, 25, 5)
  } else {
    line(c, mint, 8, -24, -33, -24, 33)
    line(c, mint, 8, 26, 31, 26, -26, 3, -26)
    line(c, mint, 8, 13, -37, 2, -26, 13, -15)
    node(c, 26, 33)
  }
  node(c, -24, -33)
  node(c, -24, 33)
}

export function changes(c: Pen, rows: Metric[], year: string) {
  const paired = rows[0]!.before !== undefined
  return ({ since, beat, pulse }: Shot) => {
    const start = 1090 + (3 - rows.length) * 103
    const span = 209 * (rows.length - 1)
    glow(c, 498, 1280, 700, trace, 0.48)
    const at = arrive(since, 0.05, 0.75)
    layer(c, at, () => {
      if (paired) mono(c, String(Number(year) - 1), 637, start - 137, 44, '#9fc2ad')
      mono(c, year, 847, start - 137, 44, mint)
      line(c, rail, 12, 177, start, 177, start + span)
      line(c, led, 4, 177, start, 177, start + span * arrive(since, 0.16, 1.15))
      const y = start + span * fract(beat / 5)
      glow(c, 177, y, 50, bright, 0.85)
      disc(c, 177, y, 8, mint)
    })
    for (const [i, row] of rows.entries()) {
      const delay = i * 0.19 + 0.12
      const reveal = arrive(since, delay, delay + 0.63)
      const y = start + i * 209
      layer(c, reveal, () => {
        c.translate((1 - reveal) * 150, y)
        box(c, 581, 9, 766, 177, 30, shadow)
        box(c, 581, 0, 766, 177, 30, '#0f211b', '#315541', 3)
        disc(c, 177, 0, 74, shadow)
        ring(c, 177, 0, 65, trace, 5)
        arc(c, 177, 0, 65, beat * 0.65 + i, beat * 0.65 + i + 1.4, bright, 6)
        glow(c, 177, 0, 66, led, 0.22 + pulse * 0.18)
        c.save()
        c.translate(177, 0)
        icon(c, row.label)
        c.restore()
        const lines = paired ? row.label.split(' ') : [row.label]
        for (const [index, text] of lines.entries()) {
          const offset = (index - (lines.length - 1) / 2) * 56
          label(c, text, 272, 17 + offset, 55, 667, ink, 'left', paired ? 260 : 435)
        }
        if (row.before !== undefined)
          label(c, format(row.before), 637, 20, 60, 616, '#b1cbb9', 'center', 176)
        box(c, 847, 0, 204, 148, 23, '#163e23')
        label(
          c,
          format(Math.round(row.count * arrive(since, delay, delay + 0.91))),
          847,
          22,
          70,
          765,
          mint,
          'center',
          183,
        )
      })
    }
  }
}

export function comparison(c: Pen, rows: Metric[], year: string) {
  return ({ since, beat }: Shot) => {
    glow(c, 550, 1270, 700, trace, 0.3)
    for (const [i, row] of rows.entries()) {
      const y = 954 + 385 * i
      const start = 0.11 + 0.29 * i
      const peak = Math.max(row.before!, row.count)
      layer(c, arrive(since, start, start + 0.52), () => {
        label(c, row.label, 112, y, 58, 725, ink, 'left', 790)
        for (const [j, n] of [row.before!, row.count].entries()) {
          const progress = arrive(since, start + 0.15 + j * 0.22, start + 0.99 + j * 0.22)
          const fraction = (n / peak) * progress
          const base = y + 97 + j * 107
          const color = j ? bright : '#8da89a'
          mono(
            c,
            j ? year : String(Number(year) - 1),
            110,
            base + 17,
            49,
            j ? mint : '#bdcfc4',
            'left',
          )
          const slots = 22
          for (let k = 0; k < slots; k++) {
            const x = 276 + k * 21
            const p = Math.max(0, Math.min(1, fraction * slots - k))
            box(c, x, base, 16, 61, 4, '#1d3529')
            if (!p) continue
            const shine = Math.abs(fract(beat * 0.155 - i * 0.37) * slots - k) < 1
            box(c, x - 8 * (1 - p), base, 16 * p, 61, 4, shine && j ? mint : color)
          }
          label(c, format(n), 967, base + 24, 73, j ? 775 : 653, j ? mint : '#d0ded6', 'right', 213)
        }
      })
    }
  }
}

export function reviews(c: Pen, angle: Pick<Angle, 'marks'>) {
  const previous = angle.marks.previousReviews
  return ({ since, enter, beat, pulse }: Shot) => {
    c.translate(540, 1238 + (1 - enter) * 152)
    glow(c, 0, 0, 650, trace, 0.42)
    c.rotate((1 - enter) * -0.3 - 0.055 + 0.016 * sin(beat * 0.6))
    for (let i = 2; i >= 0; i--) {
      c.save()
      c.rotate(-0.055 * i)
      box(c, -28 * i, 32 * i, 630, 518, 42, i ? '#0d2119' : '#0a1515', i ? rail : led, i ? 3 : 5)
      c.restore()
    }
    for (let i = 0; i < 3; i++) disc(c, -253 + i * 37, -201, 10, i === 0 ? mint : trace)
    line(c, rail, 4, -313, -154, 313, -154)
    const scan = fract(beat * 0.16)
    for (let i = 0; i < 7; i++) {
      const y = -102 + 50 * i
      const length = 98 + noise(i + 12) * 151
      const x = -236 + (i % 4) * 34
      const v = arrive(since, i * 0.075 + 0.17, i * 0.075 + 0.8)
      if (Math.abs(i - scan * 7) < 0.55) box(c, -4, y, 575, 42, 11, '#154528')
      box(c, x + (length * v) / 2, y, length * v, 20, 8, i % 2 ? mint : led)
      if (v > 0.86) box(c, x + length + 88, y, 125, 20, 8, trace)
    }
    const check = arrive(since, 0.85, 1.58)
    c.translate(
      -187 + 378 * check + 11 * sin(beat * 0.91),
      -62 + 181 * check + 18 * cos(beat * 0.83),
    )
    c.lineCap = 'round'
    line(c, shadow, 82, 91, 91, 188, 190)
    line(c, trace, 61, 91, 91, 188, 190)
    line(c, bright, 27, 133, 136, 176, 181)
    disc(c, 0, 0, 158, shadow)
    ring(c, 0, 0, 146, bright, 12)
    ring(c, 0, 0, 132, rail, 7)
    glow(c, 0, 0, 186, led, 0.55 + pulse * 0.2)
    layer(c, check, () => {
      c.scale(0.7 + 0.3 * check, 0.7 + 0.3 * check)
      line(c, mint, 34, -72, 0, -20, 50, 78, -54)
    })
    if (previous) {
      c.setTransform(1, 0, 0, 1, 0, 0)
      layer(c, arrive(since, 0.94, 1.5), () => {
        box(c, 540, 1652, 738, 103, 50, '#102a1d', trace, 3)
        label(c, previous, 540, 1672, 57, 660, mint, 'center', 675)
      })
    }
  }
}
