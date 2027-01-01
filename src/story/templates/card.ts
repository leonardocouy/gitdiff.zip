import type { Story } from '../compose'
import {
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
  sin,
  star,
  tau,
  trace,
  type Pen,
  type Shot,
} from './common'

function split(title: string) {
  const words = title.split(' ')
  const cuts = words
    .slice(1)
    .map(
      (_, index) =>
        [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')] as const,
    )
  const score = ([a, b]: readonly [string, string]) => Math.abs(a.length - b.length)
  return cuts.sort((a, b) => score(a) - score(b))[0]!
}

export function yearCard(c: Pen, story: Story, title: string, weeks: number, showRun: boolean) {
  const [first, last] = split(title)
  const seed = story.days.reduce((hash, day) => (Math.imul(hash, 31) + day.level) >>> 0, 17)
  const rows = Array.from({ length: 9 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => {
      if (row === 0) return col === 1 || (col === 2 && seed % 2 === 1)
      if (row === 1) return col === 1 || col === 3
      if (row === 2) return col > 0
      if (row === 3 || row === 4) return col === 0 || col === 4
      if (row === 5) return col > 0
      if (row === 6) return col === 0 || col >= 2
      if (row === 7) return col === 0 || col === 2 || col === 4
      return col === 1 || col === 2 || (col === 3 && seed % 3 === 0)
    }),
  )
  const stats: [string, number][] = [
    [story.summary.active === 1 ? 'DAY' : 'DAYS', story.summary.active],
    [weeks === 1 ? 'WEEK' : 'WEEKS', weeks],
    !showRun ? ['TOTAL', story.summary.total] : ['BEST RUN', story.summary.longestRun],
  ]
  return ({ since, enter, beat, pulse, exit }: Shot) => {
    const reveal = arrive(since, 0.06, 0.74)
    layer(c, 1 - exit, () => {
      mono(c, 'MY YEAR IN CODE', 540, 423, 35, mint)
      label(c, first, 540, 599 + (1 - reveal) * 36, 151, 900, ink)
      label(c, last, 540, 756 + (1 - reveal) * 60, 157, 900, bright)
    })
    c.translate(540, 1251 + (1 - enter) * 122 + 9 * sin(1.9 * since))
    c.rotate(-0.09 * (1 - enter) + 0.029 * sin(since * 1.33 - 1.7))
    c.scale(0.84 + 0.16 * enter, 0.9 + 0.1 * enter)
    glow(c, 0, 0, 650, trace, 0.53)
    for (const side of [-1, 1]) {
      const x = side * (349 + 42 * sin(1.32 * since + side))
      star(c, x, -236 * side, 33 + pulse * 12, mint)
      star(c, x + 31 * side, -236 * side + 45, 12 + pulse * 4, led)
    }
    const foil = c.createLinearGradient(-330, -335, 329, 380)
    for (const [p, col] of [
      [0, '#cafad7'],
      [0.16, '#33824a'],
      [0.46, '#85ffb3'],
      [0.73, '#1d593c'],
      [1, '#87f5af'],
    ] as const)
      foil.addColorStop(p, col)
    box(c, 0, 16, 644, 766, 58, '#0a2a20', '#183c2b', 5)
    box(c, 0, 0, 644, 766, 58, foil)
    box(c, 0, 0, 622, 744, 47, '#0d211c')
    box(c, 0, 0, 588, 710, 36, '#0b1916', '#32644c', 2)
    c.save()
    c.beginPath()
    c.roundRect(-291, -353, 582, 706, 36)
    c.clip()
    for (let i = 0; i < 28; i++) {
      c.beginPath()
      for (let j = 0; j <= 96; j++) {
        const a = (tau * j) / 96
        const rad =
          132 +
          i * 9 +
          (16 + i * 0.62) * sin(4 * a + seed + i * 0.087 + since * 0.72) +
          10 * cos(7 * a - i * 0.07)
        c.lineTo(cos(a) * rad, sin(a) * rad - 62)
      }
      c.strokeStyle = i % 5 === 0 ? '#337653' : '#1b4932'
      c.lineWidth = 2
      c.stroke()
    }
    box(c, 0, -310, 584, 86, 0, '#0b1916')
    mono(c, 'DIFF / ' + story.year, -245, -296, 34, mint, 'left')
    for (let i = 0; i < 23; i++) {
      const h = 22 + 27 * noise(seed + i)
      box(c, 75 + 7 * i, -309, i % 3 === 1 ? 5 : 3, h, 1, i % 3 === 2 ? bright : mint)
    }
    disc(c, 0, -49, 198, '#091610')
    ring(c, 0, -49, 198, trace, 3.5)
    ring(c, 0, -49, 182, rail, 1.8)
    glow(c, 0, -52, 226, led, 0.29 + 0.18 * pulse)
    c.save()
    c.translate(0, -55 + 6 * sin(beat * tau * 0.5))
    const blink = fract(beat / 6 + 0.5) > 0.949
    for (const [row, bits] of rows.entries())
      for (const [col, on] of bits.entries()) {
        if (!on) continue
        for (const side of col === 4 ? [1] : [-1, 1]) {
          const x = side * (4 - col) * 30,
            y = (row - 4) * 30
          const lit = row === 0 || row === 5 || row === 8
          box(c, x, y + 3, 28, 28, 3, trace)
          box(c, x, y, 28, 27, 3, lit ? mint : bright)
        }
      }
    for (const sign of [-1, 1]) {
      const x = sign * (57 + (seed % 4) * 2.5) + 5 * sin(since * 2)
      box(c, x, -15, 22, blink ? 6 : 32, 5, ink)
      glow(c, x, -17, 42, mint, 0.47)
    }
    c.restore()
    box(c, 0, 276, 584, 202, 0, '#0e271c')
    line(c, trace, 3, -290, 175, 290, 175)
    for (const [i, [word, count]] of stats.entries()) {
      const x = (i - 1) * 182
      if (i > 0) line(c, '#376743', 2, x - 91, 211, x - 91, 316)
      label(c, String(count), x, 266, 67, 750, ink, 'center', 157)
      mono(c, word, x, 313, 27, bright)
    }
    c.translate(-530 + 1060 * fract(since * 0.33), 0)
    c.rotate(0.34)
    const shine = c.createLinearGradient(-88, 0, 88, 0)
    shine.addColorStop(0, '#eefff900')
    shine.addColorStop(0.5, '#c8ffdc19')
    shine.addColorStop(1, '#eefff900')
    c.fillStyle = shine
    c.fillRect(-90, -610, 180, 1220)
    c.restore()
  }
}
