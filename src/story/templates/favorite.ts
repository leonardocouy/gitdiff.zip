import { format, type Rank } from '../angles'
import type { Story } from '../compose'
import {
  arrive,
  box,
  bright,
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
import { language } from './language'
import { levels } from '../theme'

export function ranking(c: Pen, rows: Rank[]) {
  return ({ t, since, pulse }: Shot) => {
    const lead = rows[0]!.count
    const spacing = rows.length === 5 ? 162 : rows.length === 4 ? 200 : 234
    const height = spacing - (rows.length === 5 ? 15 : 24)
    const compact = rows.length > 3
    glow(c, 500, 1235, 665, trace, 0.46)
    for (const [i, row] of rows.entries()) {
      const first = row.count === lead
      const rank = rows.findIndex((r) => r.count === row.count) + 1
      const delay = 0.12 + (rows.length - 1 - i) * 0.17
      const inView = arrive(since, delay, delay + 0.54)
      const fill = arrive(since, delay + 0.18, delay + 1)
      layer(c, inView, () => {
        c.translate(
          540 + (1 - inView) * (i % 2 === 0 ? 400 : -400),
          1260 + (i - (rows.length - 1) / 2) * spacing,
        )
        c.rotate((1 - inView) * (i % 2 === 0 ? 0.08 : -0.08))
        box(c, 0, 8, 858, height, 26, shadow, '#21422d', 3)
        const sheen = c.createLinearGradient(-430, 0, 430, 0)
        sheen.addColorStop(0, first ? '#184b2d' : '#12231c')
        sheen.addColorStop(1, first ? '#103622' : '#0e1b18')
        box(c, 0, 0, 858, height, 26, sheen, first ? bright : '#396247', first ? 4 : 2)
        mono(c, String(rank).padStart(2, '0'), -367, 16, 42, first ? mint : '#9dc6a6')
        line(c, first ? '#35744a' : rail, 2, -315, -height * 0.32, -315, height * 0.32)
        c.save()
        c.translate(compact ? -224 : -215, -3)
        if (row.family) language(c, row.family, compact ? 63 : 75, t, pulse)
        else mono(c, row.name.slice(0, 2).toUpperCase(), 0, 23, 68, mint)
        c.restore()
        const count = format(row.count)
        const narrow = count.length >= 5
        const textX = compact ? -132 : -104
        const barWidth = 373 - textX
        label(
          c,
          row.name,
          textX,
          7,
          66,
          725,
          ink,
          'left',
          (narrow ? 240 : 310) + (compact ? 28 : 0),
        )
        label(c, count, 379, 7, 67, 775, first ? mint : bright, 'right', narrow ? 225 : 150)
        const w = barWidth * (row.count / lead) * fill
        box(c, textX + barWidth / 2, compact ? 40 : 50, barWidth, 13, 7, '#233e2a')
        if (w > 0) box(c, textX + w / 2, compact ? 40 : 50, w, 13, 7, first ? bright : led)
      })
    }
  }
}

export function calendarMonth(c: Pen, story: Story) {
  const dates = story.days.filter((d) => new Date(d.date).getUTCMonth() === story.summary.peakMonth)
  const first = (dates[0]!.weekday + 6) % 7
  const weeks = Math.ceil((first + dates.length) / 7)
  return ({ since, enter, pulse }: Shot) => {
    c.translate(540, 1252 + 48 * (1 - enter))
    glow(c, 0, 0, 622, trace, 0.48)
    const h = weeks * 98 + 158
    box(c, 0, 9, 780, h, 46, shadow, rail, 4)
    box(c, 0, 0, 780, h, 46, '#0c1915', trace, 3)
    for (const [i, day] of ['M', 'T', 'W', 'T', 'F', 'S', 'S'].entries()) {
      mono(c, day, 98 * (i - 3), -h / 2 + 80, 40, i < 5 ? '#acc5b5' : bright)
    }
    for (const [i, day] of dates.entries()) {
      const slot = first + i,
        x = 98 * ((slot % 7) - 3),
        y = -h / 2 + 159 + Math.floor(slot / 7) * 98
      const k = arrive(since, 0.08 + i * 0.028, 0.41 + i * 0.028)
      const lit = k > 0.2 && day.count > 0
      const size = 79 + (lit ? pulse * 3 : 0)
      box(c, x, y, size, size, 14, lit ? levels[day.level]! : '#182923')
      if (lit && day.level === 4) glow(c, x, y, 77, bright, 0.24)
      mono(c, String(i + 1), x, y + 14, 36, lit && day.level >= 3 ? shadow : lit ? mint : '#90a79b')
    }
  }
}
