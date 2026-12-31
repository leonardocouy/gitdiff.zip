import { format } from '../angles'
import type { Comparison } from '../film'
import { width, height, stillFrame } from '../timeline'
import { defaultSong } from '../songs'
import { comparison } from './activity'
import { shot } from './stage'
import {
  box,
  bright,
  frame,
  glow,
  header,
  ink,
  label,
  line,
  mint,
  mono,
  rail,
  trace,
} from './common'

export function drawComparison({ previous, year, rows, slide }: Comparison, dates: string) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { alpha: false })!
  frame(c)
  glow(c, 798, 972, 780, trace, 0.29)
  header(c, 1, previous + ' → ' + year, dates)
  label(c, String(slide[0]), 540, 514, 185, 838, bright)
  label(c, slide.slice(1).join(' '), 540, 604, 61, 690, ink)
  if (rows.length === 2) {
    comparison(c, rows, year)(shot(stillFrame, defaultSong.bpm, 2))
    return canvas.toDataURL('image/png')
  }
  const step = Math.min(200, 954 / rows.length)
  const top = 1240 - (step * rows.length) / 2
  const bottom = top + step * rows.length
  box(c, 540, (top + bottom) / 2 - 42, 872, bottom - top + 106, 36, '#0d1918', '#274c36', 3)
  box(c, 847, (top + bottom) / 2 - 42, 216, bottom - top + 100, 30, '#11301e')
  mono(c, previous, 615, top - 28, 46, '#b6ccbe')
  mono(c, year, 847, top - 28, 46, mint)
  for (const [i, row] of rows.entries()) {
    const y = top + i * step
    line(c, rail, 3, 132, y, 948, y)
    const lines = row.label.split('\n')
    for (const [index, text] of lines.entries()) {
      const offset = (index - (lines.length - 1) / 2) * 46
      label(c, text, 142, y + step / 2 + 15 + offset, 49, 605, ink, 'left', 348, -0.034)
    }
    const peak = Math.max(row.count, row.before, 1)
    for (const [j, n] of [row.before, row.count].entries()) {
      const x = j ? 847 : 615
      label(
        c,
        format(n),
        x,
        y + step / 2 + 10,
        58,
        j ? 760 : 636,
        j ? mint : '#c4d8cd',
        'center',
        182,
      )
      box(c, x, y + step - 22, 148, 8, 4, rail)
      const len = (148 * n) / peak
      if (len) box(c, x - 74 + len / 2, y + step - 22, len, 8, 4, j ? bright : '#8da89a')
    }
  }
  return canvas.toDataURL('image/png')
}
