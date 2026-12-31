import {
  type Pen,
  type Shot,
  box,
  mono,
  glow,
  trace,
  rail,
  mint,
  fract,
  noise,
  arrive,
  layer,
  ink,
  led,
  disc,
  bright,
  sin,
  cos,
  shadow,
  abs,
  floor,
} from './common'
import type { EditedStory } from '../angles'
import { language } from './language'
import { levels } from '../theme'

const glyphs = {
  question: ['01110', '11011', '00011', '00110', '00100', '00000', '00100'],
  g: ['11000', '01100', '00110', '00011', '00110', '01100', '11000'],
  l: ['00011', '00110', '01100', '11000', '01100', '00110', '00011'],
  slash: ['00001', '00011', '00110', '00100', '01100', '11000', '10000'],
  bar: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
}
type Glyph = keyof typeof glyphs
function screenGradient(c: Pen) {
  const g = c.createLinearGradient(-370, -203, 306, 220)
  g.addColorStop(0, '#183428')
  g.addColorStop(0.24, '#0b2119')
  g.addColorStop(1, '#071611')
  return g
}
function message(c: Pen, icons: Glyph[], t: number, since: number, animate: boolean) {
  const dots = icons.length === 3 ? 38 : 50
  const w = icons.length * 6 - 1
  const dx = (i: number) => (i - (w - 1) / 2) * dots
  const appear = animate ? arrive(since, 0, 0.56) : 1
  const step = fract(t * 0.8) * 14 - 4
  for (let b = 0; b < icons.length; b++) {
    const key = icons[b]!
    const x = 6 * b
    if (key === 'bar' && fract(t * 1.2) > 0.7) continue
    for (const [i, row] of glyphs[key].entries()) {
      for (let j = 0; j < 5; j++) {
        if (row[j] === '0' || x + j >= w * appear) continue
        const px = dx(x + j),
          py = (i - 3) * dots
        glow(c, px, py, dots * 1.55, led, 0.26)
        const col = abs(step - i) < 1.1 || key === 'bar' ? mint : bright
        box(c, px, py, dots * 0.89, dots * 0.89, 3, col)
        c.fillStyle = mint + '5a'
        c.fillRect(px - dots * 0.39, py - dots * 0.4, dots * 0.78, 3)
      }
    }
  }
}
export function terminal(c: Pen, story: EditedStory) {
  const { edit } = story
  const question = edit?.kind === 'weekend'
  const pool = '01><_[]{}$+*./%'
  return ({ t, beat, pulse, scene, since, exit }: Shot) => {
    const shut = scene === 0 ? 1 : arrive(since, 0, 0.26)
    c.save()
    c.beginPath()
    c.rect(0, 738, 1080, 1182)
    c.clip()
    for (let i = 0; i < 36; i++) {
      const x = 15 + i * 30
      const pos = fract(t * (0.17 + noise(i * 2) * 0.13) + noise(11 * i)) * 1720 + 635
      for (let j = 0; j < 17; j++) {
        const y = pos - j * 36
        if (y < 760 || y > 1920 || (x > 75 && x < 1005 && y > 960 && y < 1590)) continue
        const char = pool[floor(noise(i * 360 + j * 58 + floor(t * 2)) * pool.length)]!
        layer(c, (1 - j / 17) * 0.65, () => mono(c, char, x, y, 24, j === 0 ? mint : led))
      }
    }
    c.restore()
    const lift = 23 * sin(0.89 * t) + pulse * 2
    c.translate(540, 1250 + lift)
    const k = 0.984 + 0.021 * cos(t * 0.85)
    c.scale(k, k)
    glow(c, 0, -30, 650, trace, 0.27)
    box(c, 0, 33, 915, 686, 51, '#07100f', '#030809', 10)
    const body = c.createLinearGradient(-401, -341, 398, 324)
    body.addColorStop(0, '#64796f')
    body.addColorStop(0.13, '#374940')
    body.addColorStop(0.24, '#1f2d29')
    body.addColorStop(0.68, '#111c1a')
    body.addColorStop(0.92, '#30433c')
    body.addColorStop(1, '#53695c')
    box(c, 0, 0, 915, 674, 49, body, '#647a6c', 3)
    box(c, 0, -12, 861, 559, 39, '#08110e', '#586d61', 3.5)
    box(c, 0, -12, 842, 544, 31, '#08100e', shadow, 5)
    c.save()
    c.translate(0, -12)
    box(c, 0, 0, 817, 510, 32, screenGradient(c), '#24563e', 4)
    c.clip()
    glow(c, 0, 0, 420, trace, 0.2)
    for (let y = -245; y <= 245; y += 50)
      for (let x = -397; x < 398; x += 50) box(c, x, y, 2.8, 2.8, 1, rail)
    layer(c, shut * (1 - exit), () => {
      if (scene === 0) message(c, question ? ['question', 'bar'] : ['g', 'bar'], t, since, false)
      if (scene === 1) {
        const shown = arrive(since, 0.01, 0.95)
        for (const [i, d] of story.days.entries()) {
          const x = ((i % 27) - 13) * 27.1,
            y = (floor(i / 27) - (Math.ceil(story.days.length / 27) - 1) / 2) * 30
          const lit = (i + 0.5) / story.days.length <= shown && d.count > 0
          box(c, x, y, 22, 24, 3, lit ? levels[Math.min(4, d.level + 1)]! : '#1b392a')
          if (lit && d.level > 2) glow(c, x, y, 38, bright, 0.34)
        }
      }
      if (scene === 2 || scene === 3) {
        const family = scene === 2 ? edit?.marks.first : edit?.marks.second
        const n = scene === 3 ? (edit?.marks.after ?? story.run.length) : edit?.marks.before
        const count = n && n <= 32 ? n : 0
        const shown = arrive(since, 0, 0.52)
        c.save()
        c.translate(0, count ? -32 : 0)
        c.scale(0.82, 0.82)
        if (family) {
          c.beginPath()
          c.rect(-400, -242, 800 * shown, 484)
          c.clip()
          language(c, family, 202, t, pulse)
        } else message(c, scene === 2 ? ['g', 'bar'] : ['l', 'slash', 'g'], t, since, true)
        c.restore()
        if (!count) {
          box(c, 0, 210, 640, 9, 4, rail)
          box(c, -320 + 320 * shown, 210, 640 * shown, 9, 4, led)
        }
        for (let j = 0; j < count; j++) {
          const dw = 640 / count
          const on = arrive(since, 0.18, 1.23) * count > j
          box(
            c,
            (j - (count - 1) / 2) * dw,
            174,
            dw - 7,
            33,
            4,
            on ? (scene === 3 ? mint : led) : rail,
          )
        }
      }
      if (scene === 4) message(c, ['l', 'slash', 'g'], t, since, true)
    })
    c.fillStyle = '#06160936'
    for (let y = -254; y < 256; y += 5) c.fillRect(-411, y, 822, 2.2)
    const beam = (fract(t * 0.62) - 0.5) * 728
    const sweep = c.createLinearGradient(0, beam - 53, 0, beam + 18)
    sweep.addColorStop(0, bright + '00')
    sweep.addColorStop(0.7, bright + '20')
    sweep.addColorStop(0.98, mint + '16')
    sweep.addColorStop(1, bright + '00')
    c.fillStyle = sweep
    c.fillRect(-411, beam - 53, 822, 71)
    const glare = c.createLinearGradient(-332, -268, -110, 102)
    glare.addColorStop(0, ink + '12')
    glare.addColorStop(0.52, ink + '02')
    glare.addColorStop(1, ink + '00')
    c.fillStyle = glare
    c.fillRect(-413, -255, 828, 507)
    c.restore()
    for (let i = 0; i < 14; i++) box(c, -364 + i * 22, 285, 11, 33, 4, shadow, '#405a4c')
    for (let i = 0; i < 3; i++) {
      const x = 291 + i * 42
      disc(c, x, 285, 12, shadow)
      disc(c, x, 285, 8, i >= 1 || fract(beat) < 0.42 ? bright : trace)
      glow(c, x, 285, 23, led, 0.4)
    }
    for (let j = 0; j < 3; j++) {
      const n = j === 2 ? 10 : 14,
        step = 65 + j * 5,
        y = 383 + 55 * j
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2 + j * 0.08) * step
        const z = fract(t * 0.9 + j * 0.2 + i * 0.074)
        const p = Math.exp(-Math.pow((z - 0.65) * 13, 2))
        const yy = y + 8 * p
        box(c, x, yy + 9, step - 7, 39, 7, '#0b1614', rail, 2)
        box(
          c,
          x,
          yy,
          step - 7,
          36,
          7,
          p > 0.72 ? bright : '#1d352b',
          p > 0.45 ? bright : '#3f6250',
          2,
        )
        box(c, x, yy - 2, 10, 4, 1, p > 0.72 ? rail : led)
      }
    }
  }
}
