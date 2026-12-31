import type { Story } from './compose'
import { arrange } from './layout'
import { levels, shadows, sides, theme } from './theme'
import { height, mix, progress, width } from './timeline'
import {
  arrive,
  box,
  bright,
  clamp,
  ease,
  gray,
  glow,
  ink,
  label,
  layer,
  mint,
  polygon,
  type Pen,
  type Shot,
} from './templates/common'

export function skyline(c: Pen, story: Story, ending: string) {
  const { days, summary } = story
  const { skyline: bars, halfWidth } = arrange(story)
  const gradient = c.createRadialGradient(540, 1130, 40, 540, 1130, 940)
  gradient.addColorStop(0, '#113326')
  gradient.addColorStop(1, theme.background)
  return ({ t }: Shot) => {
    c.fillStyle = theme.background
    c.fillRect(0, 0, width, height)
    layer(c, 0.75, () => {
      c.fillStyle = gradient
      c.fillRect(0, 0, width, height)
    })
    for (let y = 420; y < height; y += 42) {
      c.fillStyle = 'rgba(120,166,153,' + 0.21 * clamp((y - 400) / 900) + ')'
      for (let x = 14; x < width; x += 42) c.fillRect(x, y, 3, 3)
    }
    const morph = ease(t, 11.58, 12.34)
    const turn = arrive(t, 11.57, 12.88)
    const build = progress(t, 11.69, 12.93)
    const number = Math.round(summary.total * (1 - (1 - build) ** 2))
    layer(c, arrive(t, 11.67, 12.24), () => {
      const digits = number.toLocaleString('en-US')
      if (digits.length > 12) {
        const middle = digits.lastIndexOf(',', digits.length / 2 + 2) + 1
        label(c, digits.slice(0, middle), 540, 454, 167, 810, ink)
        label(c, digits.slice(middle), 540, 593, 167, 810, ink)
      } else label(c, digits, 540, 562, 248, 900, ink)
      label(
        c,
        summary.total === 1 ? 'GitHub contribution' : 'GitHub contributions',
        540,
        668,
        75,
        618,
        gray,
      )
      label(c, 'across ' + story.daysLabel + '.', 540, 758, 78, 685, ink)
      const pride = arrive(t, 12.93, 13.43)
      layer(c, pride, () => label(c, ending, 540, 880 + (1 - pride) * 36, 100, 760, bright))
    })
    for (const bar of bars) {
      const { day, from } = bar
      const x = mix(from?.x ?? 540, bar.x, turn)
      const y = mix(from?.y ?? 1130, bar.y, turn)
      const delay = (day.index / days.length) * 1.25
      const grow = arrive(t, 11.93 + delay, 12.78 + delay)
      const h = bar.rise * grow
      const w = halfWidth * (from ? 1 : morph),
        v = w * 0.5
      if (from && morph < 1) {
        const size = from.size * (1 - morph)
        layer(c, 1 - morph, () => box(c, x, y, size, size, size * 0.17, bright))
      }
      if (!w) continue
      layer(c, morph, () => {
        const lone = day.count && summary.active === 1
        if (lone) glow(c, x, y - h, 116, bright, grow * 0.58)
        polygon(
          c,
          lone ? levels[2]! : shadows[day.level]!,
          x - w,
          y - h,
          x,
          y + v - h,
          x,
          y + v,
          x - w,
          y,
        )
        polygon(
          c,
          lone ? levels[1]! : sides[day.level]!,
          x + w,
          y - h,
          x,
          y + v - h,
          x,
          y + v,
          x + w,
          y,
        )
        const flash = grow > 0.18 && grow < 0.8 && day.count > 0
        polygon(
          c,
          lone || flash ? mint : levels[day.level]!,
          x - w,
          y - h,
          x,
          y - v - h,
          x + w,
          y - h,
          x,
          y + v - h,
        )
      })
    }
  }
}
