import { arrive, ease, mix } from '../timeline'
import { disc, fract, noise, stroke, tau, type Art, type Pen } from './stage'

export const bloomInk = '#113e34',
  bloomAccent = '#283fae'
const forest = '#145340',
  green = '#318865',
  mint = '#95c98a',
  paper = '#fff5dc'
const dyes = [
  ['#3145cd', '#657aff', '#d8e0ff'],
  ['#ff5a31', '#ff8352', '#ffc28d'],
  ['#ffafbc', '#ff91b3', '#ffd3dc'],
  ['#ffa91c', '#ffca41', '#fff195'],
  ['#5c3c91', '#9477c8', '#cec8ff'],
] as const
const spots = [
  [137, 1007, 123, 3],
  [805, 1120, 179, 2],
  [966, 1394, 149, 1],
  [545, 1091, 226, 0],
  [251, 1261, 189, 1],
  [46, 1453, 141, 2],
  [641, 1403, 143, 3],
  [388, 1501, 169, 2],
  [831, 1605, 177, 0],
  [123, 1703, 119, 3],
  [560, 1644, 132, 4],
  [976, 960, 100, 3],
] as const

function leaf(c: Pen, x: number, y: number, r: number, angle: number, color: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(r, r)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(-0.48, -0.3, -0.31, -0.74, 0, -1)
  c.bezierCurveTo(0.23, -0.76, 0.38, -0.37, 0, 0)
  c.fill()
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(-0.09, -0.42, 0, -0.89)
  stroke(c, '#fff5dc70', 0.014)
  c.restore()
}

function flower(
  c: Pen,
  x: number,
  y: number,
  r: number,
  palette: number,
  levels: number[],
  turn: number,
  open: number,
  beat: number,
) {
  if (!levels.length || open <= 0) return
  const dye = dyes[palette]!
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  const unit = (1 + 0.018 * Math.sin(beat * tau)) * r * open
  c.scale(unit, unit)
  const n = levels.length
  const outer = n > 17 ? Math.ceil(n * 0.61) : n
  for (let i = 0; i < n; i++) {
    const inner = i >= outer
    const angle = inner ? ((i - outer + 0.5) * tau) / (n - outer) : (i * tau) / Math.max(outer, 5)
    const length = (0.858 + levels[i]! * 0.044) * (inner ? 0.74 : 1)
    const w = Math.min(0.55, 4.35 / Math.max(5, inner ? n - outer : outer))
    c.save()
    c.rotate(angle)
    c.scale(w * length, length)
    c.fillStyle = dye[(i % 3 === 0) !== inner ? 1 : 0]
    c.beginPath()
    c.moveTo(0, -0.1)
    c.bezierCurveTo(-0.66, -0.19, -1.33, -0.97, -0.29, -1)
    c.quadraticCurveTo(0.12, -0.95, 0.47, -0.994)
    c.bezierCurveTo(1.29, -0.82, 0.59, -0.23, 0, -0.1)
    c.fill()
    c.fillStyle = dye[2] + 'ae'
    c.beginPath()
    c.moveTo(-0.02, -0.22)
    c.quadraticCurveTo(-0.32, -0.5, -0.14, -0.85)
    c.quadraticCurveTo(-0.09, -0.52, 0.08, -0.23)
    c.fill()
    c.restore()
  }
  disc(c, 0.012, 0.018, 0.316, '#59212329')
  disc(c, 0, 0, 0.289, palette === 3 ? '#783316' : '#ffd345')
  for (let i = 0; i < 42; i++) {
    const a = i * 2.399963,
      rad = 0.036 * Math.sqrt(i)
    disc(c, Math.cos(a) * rad, Math.sin(a) * rad, 0.019, i % 3 ? bloomInk : paper)
  }
  c.restore()
}

export const bloom: Art = (c, story) => {
  const active = story.days.filter((d) => d.count)
  const months = spots.map((_, i) =>
    active.filter((d) => Number(d.date.slice(5, 7)) === i + 1).map((d) => d.level),
  )
  const weekend = story.highlights
    .filter((g) => g.cells.length)
    .map((g) => g.cells.map((d) => d.level))
  const run = story.run.map((d) => d.level)
  const full = months.filter((m) => m.length)
  return ({ t, beat }) => {
    c.fillStyle = paper
    c.fillRect(0, 0, 1080, 1920)
    const spring = ease(t, 1.85, 3.11)
    const twins = ease(t, 5.24, 6.22) - ease(t, 8.38, 9.15)
    const wreath = ease(t, 8.48, 9.33) - ease(t, 11.49, 12.34)
    const finale = ease(t, 11.57, 12.78)
    const garden = spring * (1 - twins - wreath)
    const sway = Math.sin(0.93 * t)
    c.fillStyle = '#eee9be'
    c.beginPath()
    c.ellipse(540, 1484, 570 + 100 * garden, 594, 0, 0, tau)
    c.fill()
    for (let i = 0; i < 34; i++) {
      const x = 18 + noise(i) * 1044 + 18 * Math.sin(i + t)
      const y = 890 + fract(noise(i + 76) - t * 0.036) * 924
      const r = 12 + noise(i + 40) * 23
      leaf(c, x, y, r, i + t, dyes[i % 5]![1])
    }
    for (let i = 0; i < 17; i++) {
      const x = 65 * i + 18 * Math.sin(0.73 * t + i)
      const r = 220 + noise(i) * 314
      const y = 1934 + noise(i + 15) * 120
      leaf(
        c,
        x,
        y,
        r,
        0.7 * Math.sin(i * 4) + sway * 0.06,
        i % 3 === 0 ? forest : i % 2 ? mint : green,
      )
    }
    function stem(x: number, y: number, scale: number, i: number) {
      if (scale <= 0) return
      const offset = Math.sin(i * 3.22) * 183
      const from = 540 + 0.44 * (x - 540)
      const halfway = mix(x, from, 0.32) + offset * 0.6
      const branchY = mix(y, 1850, 0.48)
      c.beginPath()
      c.moveTo(from, 1960)
      c.bezierCurveTo(from + offset, 1640, x + offset, branchY, x, y)
      stroke(c, i % 2 ? forest : green, scale * 13)
      leaf(c, halfway, branchY, 214 * scale, 0.87 + 0.2 * Math.cos(t + i), green)
      leaf(c, halfway, branchY + 43, 203 * scale, -0.98 + 0.1 * sway, i % 2 ? mint : forest)
    }
    if (spring < 1) {
      const open = 1 - spring
      const x = 540 + 27 * sway
      stem(x, 1334, open, 0)
      flower(c, x, 1306, 338, 0, [active[0]!.level], 0.33 * Math.sin(t), open, beat)
      for (let i = 1; i <= 8; i++) {
        const a = (tau * i) / 9 + 0.33 * Math.sin(t)
        const fill = ease(t, 0.57 + i * 0.09, 1 + i * 0.09) * open
        if (active.length > i) flower(c, x, 1306, 338, 0, [active[i]!.level], a, fill, beat)
      }
    }
    if (garden > 0) {
      const plants = full.map((levels, i) => {
        const [left, y, r, color] = spots[full.length === 1 ? 3 : i]!
        const size = garden * (0.83 + 0.17 * finale) * arrive(t, 2.03 + i * 0.116, 2.9 + i * 0.116)
        const x = left + Math.sin(i * 1.92 + t) * 18
        return { levels, x, y: y + 28 * (1 - size) + 14 * Math.sin(i + t), r, color, size }
      })
      for (const [i, p] of plants.entries()) stem(p.x, p.y, p.size, i)
      for (const [i, p] of plants.entries()) {
        flower(
          c,
          p.x,
          p.y,
          p.r,
          p.color,
          p.levels,
          0.142 * Math.sin(i + t) + 0.073 * t,
          p.size,
          beat,
        )
      }
    }
    if (twins > 0) {
      for (const [i, levels] of weekend.entries()) {
        const x = 540 + (i - (weekend.length - 1) / 2) * 478 + 22 * sway
        const y = 1169 + i * 217
        stem(x, y, twins, i + 3)
        flower(c, x, y, 298, i ? 1 : 0, levels, (i ? -0.24 : 0.16) * t, twins, beat)
      }
    }
    if (wreath > 0) {
      const groups = Math.ceil(run.length / 13)
      for (let i = 0; i < groups; i++) {
        const angle = (i * tau) / groups + t * 0.21
        const radius = groups === 1 ? 0 : 257
        const x = 540 + Math.sin(angle) * radius
        const y = 1321 - Math.cos(angle) * radius
        leaf(c, x, y, 174 * wreath, angle + 0.74, green)
        leaf(c, x, y, 176 * wreath, angle - 0.79, forest)
        const size = groups === 1 ? 305 : Math.min(235, 1170 / groups)
        const start = Math.floor((i * run.length) / groups),
          end = Math.floor(((i + 1) * run.length) / groups)
        flower(c, x, y, size, i % 5, run.slice(start, end), angle, wreath, beat)
      }
    }
  }
}
