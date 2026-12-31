import {
  type Pen,
  type Shot,
  mono,
  glow,
  PI,
  trace,
  rail,
  mint,
  fract,
  noise,
  tau,
  arrive,
  ease,
  layer,
  line,
  ink,
  led,
  disc,
  bright,
  sin,
  cos,
  branch,
  ring,
  arc,
} from './common'
import type { EditedStory } from '../angles'
import { language } from './language'
import { families } from '../../calendar/evidence'
function tube(
  c: Pen,
  path: Path2D,
  length: number,
  t: number,
  accent: string,
  weak: string,
  rate: number,
) {
  const stroke = (s: string, w: number) => {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke(path)
  }
  stroke('#020807', 100)
  stroke('#426653', 91)
  stroke('#1a3c2d', 86)
  stroke('#071510', 74)
  stroke(weak, 62)
  stroke(accent + '69', 39)
  stroke('#153726', 34)
  stroke(accent + '90', 26)
  stroke(accent, 16)
  c.save()
  c.lineCap = 'butt'
  c.setLineDash([6, 18])
  stroke('#060f10a1', 86)
  c.setLineDash([])
  stroke(accent, 12)
  layer(c, 0.5, () => stroke(accent, 24))
  c.shadowBlur = 17
  c.shadowColor = accent
  const unit = length / 4
  c.setLineDash([61, unit - 61])
  c.lineDashOffset = -t * rate
  stroke(accent, 22)
  stroke('#ecfff3', 8)
  c.setLineDash([])
  c.restore()
}
function socket(
  c: Pen,
  x: number,
  y: number,
  r: number,
  t: number,
  color: string,
  mark: string,
  pulse: number,
  hot: number,
) {
  c.save()
  c.translate(x, y)
  c.scale(r / 100, r / 100)
  glow(c, 0, 16, 181, color, 0.24 + hot * 0.2)
  const shell = c.createLinearGradient(-80, -96, 48, 93)
  shell.addColorStop(0, '#334942')
  shell.addColorStop(0.14, '#849b91')
  shell.addColorStop(0.21, '#394640')
  shell.addColorStop(0.57, '#0f191b')
  shell.addColorStop(0.91, '#5b7167')
  shell.addColorStop(1, '#46554e')
  disc(c, 0, 20, 104, '#050a0a')
  disc(c, 0, 15, 102, '#32463e')
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    line(c, '#0f201e', 4, 100 * cos(a), 100 * sin(a), 100 * cos(a), 16 + 100 * sin(a))
  }
  c.fillStyle = shell
  c.beginPath()
  c.arc(0, 0, 102, 0, tau)
  c.fill()
  disc(c, 0, 0, 94, '#091311')
  ring(c, 0, 0, 87, '#365742', 2.5)
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 + t * 0.41
    arc(c, 0, 0, 87, a, a + 0.52, color, k % 2 === 0 ? 3.7 : 1.8)
  }
  const lens = c.createRadialGradient(-16, -37, 0, 4, 5, 85)
  lens.addColorStop(0, '#1e5135')
  lens.addColorStop(0.59, '#123823')
  lens.addColorStop(0.87, '#091d15')
  lens.addColorStop(1, '#44855c')
  c.fillStyle = lens
  c.beginPath()
  c.arc(0, 0, 77, 0, tau)
  c.fill()
  ring(c, 0, 0, 77, color, 4)
  glow(c, 0, 0, 89, color, 0.12 + 0.24 * pulse + 0.22 * hot)
  c.save()
  c.shadowColor = led
  c.shadowBlur = 17
  if (mark === 'merge') {
    c.scale(1, 1)
    c.lineCap = 'round'
    line(c, mint, 10, -35, 34, -35, 7, -6, -21, 0, -40)
    line(c, mint, 10, 35, 34, 35, 7, 6, -21, 0, -40)
    for (const [x, y] of [
      [-35, 35],
      [35, 35],
      [0, -37],
    ]) {
      disc(c, x!, y!, 15, mint)
      disc(c, x!, y!, 6, '#10381f')
    }
  } else if (mark === 'branch') {
    c.translate(-49, -49)
    c.scale(6, 6)
    c.fillStyle = mint
    c.fill(branch)
  } else {
    const family = families.find((f) => f === mark)
    if (family) {
      c.shadowBlur = 0
      language(c, family, 59, t, pulse)
    } else
      mono(c, mark, 0, 20, mark.length > 2 ? Math.min(47, Math.floor(186 / mark.length)) : 58, ink)
  }
  c.restore()
  arc(c, 0, 0, 69, 3.78, 5.58, '#ddffee48', 3)
  c.restore()
}
export function merge(c: Pen, story: EditedStory, mixed = false) {
  const { edit } = story
  const weekend = edit?.kind === 'weekend'
  const joint = edit?.marks.after ?? story.run.length
  const active = story.days.filter((d) => d.count)
  return ({ t, scene, since, pulse }: Shot) => {
    const show = ease(t, 2.24, 3.1) - ease(t, 5.32, 6.0)
    const together = mixed ? ease(t, 9.49, 10.38) : ease(t, 8.39, 9.71) - ease(t, 11.63, 12.73)
    const finish = ease(t, 11.45, 12.61)
    const h = 1094 + 55 * show + 244 * together + 33 * finish + 10 * sin(t * 1.6)
    const split = 298 - 24 * show - 268 * together + 17 * sin(t * 1.2)
    const bottom = 1488 + 13 * cos(t * 1.65) - 90 * together - 42 * finish
    const middle = (bottom + h) / 2
    glow(c, 540, 1324, 618, trace, 0.4)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    for (let k = 0; k < 8; k++) {
      const x = 90 + 129 * k
      const dx = (k % 2 === 1 ? 1 : -1) * 55
      const p = new Path2D()
      p.moveTo(x, 1920)
      p.lineTo(x, 1683)
      p.bezierCurveTo(x, 1550, x + dx, 1490, x + dx, 1390)
      p.lineTo(x + dx, 870)
      c.strokeStyle = '#1d482e'
      c.lineWidth = 2
      c.stroke(p)
      for (let j = 0; j < 6; j++) {
        const y = 899 + fract(0.5 + noise(2 * j + 7 * k) - t * (0.07 + noise(k * 9) * 0.076)) * 1050
        const xj = x + dx * (1 - ease(y, 1390, 1683))
        disc(c, xj, y, 12, '#0d1f19')
        ring(c, xj, y, 10, j === 2 ? trace : rail, 3)
      }
    }
    for (const side of [-1, 1]) {
      const x = 540 + side * split
      const a = side < 0 ? mint : bright
      const from = side < 0 ? '#407456' : trace
      const p = new Path2D()
      p.moveTo(x + side * 536, 1980)
      p.bezierCurveTo(x + side * 369, 1740, x, 1840, x, bottom + 56)
      p.lineTo(x, bottom - 76)
      p.bezierCurveTo(x, middle - 75, 540, middle + 22, 540, h)
      tube(c, p, 1100, t, a, from, 191)
      for (let j = 0; j < 4; j++) {
        const d = new Path2D()
        d.moveTo(x, 1895)
        d.lineTo(x + side * (70 + j * 19), bottom + 203)
        d.bezierCurveTo(x + side * (72 + j * 21), bottom + 49, x, bottom + 106, x, bottom)
        c.lineWidth = 2.8
        c.strokeStyle = trace
        c.stroke(d)
      }
    }
    const out = new Path2D()
    out.moveTo(540, h)
    out.lineTo(540, 834)
    tube(c, out, 680, t, bright, trace, 292)
    for (const dir of [-1, 1]) {
      const x = 540 + dir * split
      const r = 117 + 2.2 * pulse + 9 * show
      if (together < 0.98)
        layer(c, 1 - together, () =>
          socket(
            c,
            x,
            bottom,
            r,
            t,
            dir < 0 ? mint : bright,
            weekend
              ? dir < 0
                ? 'SAT'
                : 'SUN'
              : ((dir < 0 ? edit?.marks.first : edit?.marks.second) ?? 'branch'),
            pulse,
            scene === 2 ? 1 : 0,
          ),
        )
    }
    const r = 148 + 18 * finish + 46 * together + 2 * pulse
    layer(c, show, () => {
      for (let i = 0; i < active.length; i++) {
        const a = (tau * i) / active.length - 0.22 * t
        const n = 178 + active[i]!.level * 8
        line(
          c,
          i / active.length < arrive(since, 0, 0.88) ? led : rail,
          2.4,
          173 * cos(a) + 540,
          173 * sin(a) + h,
          n * cos(a) + 540,
          n * sin(a) + h,
        )
      }
    })
    layer(c, together, () => {
      if (joint > 52) {
        ring(c, 540, h, 295, trace, 14)
        arc(c, 540, h, 295, t * 2, t * 2 + 4.9, bright, 10)
        return
      }
      const size = Math.min(1, 27 / joint)
      for (let j = 0; j < joint; j++) {
        const a = (j * tau) / joint + t * 0.28
        const d = 296 + 7 * sin(t * 2 + 3 * a)
        const v = mixed
          ? arrive(t, 9.71 + (0.83 * j) / joint, 9.96 + (0.83 * j) / joint)
          : arrive(
              t,
              8.8 + j * Math.min(0.046, 1.15 / joint),
              9.05 + j * Math.min(0.046, 1.15 / joint),
            )
        line(c, trace, 7, 540 + 190 * cos(a), h + 190 * sin(a), 540 + d * cos(a), h + d * sin(a))
        const x = 540 + d * cos(a),
          y = h + d * sin(a)
        disc(c, x, y, 30 * size, '#0a1915')
        ring(c, x, y, 26 * size, v > 0.5 ? led : rail, 5)
        disc(c, x, y, 15 * size, v > 0.5 ? mint : trace)
        if (v > 0.5) glow(c, x, y, 64, bright, 0.48)
      }
    })
    socket(
      c,
      540,
      h,
      r,
      t,
      bright,
      weekend && together < 0.55
        ? 'merge'
        : scene === 3
          ? joint > 9999
            ? 'merge'
            : String(joint)
          : finish > 0.45
            ? 'branch'
            : 'merge',
      pulse,
      together,
    )
  }
}
