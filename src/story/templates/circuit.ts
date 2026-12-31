import {
  type Pen,
  type Shot,
  box,
  glow,
  PI,
  trace,
  rail,
  mint,
  fract,
  noise,
  arrive,
  mix,
  ease,
  layer,
  line,
  ink,
  led,
  disc,
  bright,
  sin,
  cos,
  shadow,
  branch,
} from './common'
import { levels } from '../theme'
import type { Story } from '../compose'
import { gridFor } from './stage'

export function circuit(c: Pen, { days }: Story) {
  const { columns, rows } = gridFor(days.length, 0)!
  const unit = Math.min(88, 384 / columns)
  const dots = days.map((day) => ({
    day,
    x: ((day.index % columns) - (columns - 1) / 2) * unit,
    y: (Math.floor(day.index / columns) - (rows - 1) / 2) * unit,
    fill: day.count ? levels[Math.min(4, day.level + 1)]! : '#163029',
  }))
  const pinX = Array.from({ length: 30 }, (_, i) => (i - 14.5) * 16)
  return ({ t, since, pulse }: Shot) => {
    const opening = 1 - ease(t, 2.25, 3.25)
    const unfold = ease(since, 2.83, 3.58)
    const rotate = PI * 0.237 + 0.085 * sin(t * 0.68)
    const ca = cos(rotate),
      sa = sin(rotate)
    const tilt = 0.551 + 0.115 * (1 - opening) + 0.035 * sin(t * 0.85)
    const lift = 39 + 8 * sin(t * 1.75) + pulse * 3
    const mag = 1 + 0.055 * opening + 0.02 * sin(t * 1.15)
    const y = 1428 + 8 * sin(0.85 * t)
    function plane(z: number, draw: () => void) {
      c.save()
      c.setTransform(ca * mag, sa * tilt * mag, -sa * mag, ca * tilt * mag, 540, y - z * mag)
      draw()
      c.restore()
    }
    const rims = (
      w: number,
      h: number,
      z: number,
      depth: number,
      side: string,
      top: string,
      edge: string,
    ) => {
      c.save()
      for (let n = depth; n > 0; n -= 2)
        plane(z - n, () => box(c, 0, 0, w, h, 19, side, n % 10 === 0 ? '#152821' : '', 3))
      plane(z, () => box(c, 0, 0, w, h, 19, top, edge, 3))
      c.restore()
    }
    const roof = 139 + lift
    layer(c, 1 - unfold * 0.93, () => {
      glow(c, 540, 1410, 770, '#0f612c', 0.38)
      plane(0, () => {
        c.lineCap = 'round'
        for (let side = 0; side < 4; side++) {
          c.save()
          c.rotate(PI * 0.5 * side)
          for (const [i, x] of pinX.entries()) {
            const len = 40 + 20 * ((i * 3 + side) % 9)
            const delta = x * 0.68
            const h = 365 + len
            const v = fract(noise(i * 2.34 + side * 31) + t * (0.29 + noise(i * 3 + side) * 0.44))
            const a = [x, 217, x, h, x + delta, h + Math.abs(delta), x + delta, 1300]
            line(c, '#080f11', 10, ...a)
            line(c, i % 3 === 0 ? trace : '#1b4935', 3.6, ...a)
            if (i % 4 === 0) {
              disc(c, x, h, 9, shadow)
              disc(c, x, h, 6, trace)
              disc(c, x, h, 2, mint)
            }
            if (i % 3 !== 2) {
              const p = (side % 2 ? v : 1 - v) * 750
              c.setLineDash([42 + 10 * (i % 3), 1400])
              c.lineDashOffset = -p
              line(c, led, 5, ...a)
              c.setLineDash([9, 1400])
              c.lineDashOffset = -p - 5
              line(c, mint, 6, ...a)
              c.setLineDash([])
            }
          }
          for (let i = 0; i < 10; i++) {
            const s = i % 2 ? 1 : -1
            const px = (420 + 99 * (i % 4)) * s,
              py = 250 + 44 * i
            box(c, px, py, 40, 73, 5, shadow, '#204633', 3)
            box(c, px, py - 26, 35, 12, 2, '#436055')
            box(c, px, py + 26, 35, 12, 2, '#345044')
          }
          c.restore()
        }
        box(c, 0, 0, 675, 675, 34, '#060c0de0', rail, 5)
        box(c, 0, 0, 655, 655, 28, '#112920', trace, 2)
        for (const x of [-299, 299])
          for (const y of [-299, 299]) {
            disc(c, x, y, 18, '#050f0e')
            disc(c, x, y, 12, '#30473d')
            line(c, '#071810', 5, x - 10, y, x + 10, y)
          }
      })
      rims(577, 577, 35, 31, '#07120f', '#111e19', '#416454')
      plane(38, () => {
        for (let i = 0; i < 4; i++) {
          c.rotate(PI / 2)
          for (const x of pinX) {
            box(c, x, 281, 10, 43, 2, '#658f73')
            box(c, x, 293, 8, 6, 1, '#c7e7d0')
          }
        }
      })
      rims(544, 544, 65, 24, '#112c20', '#162b22', trace)
      plane(68, () => {
        glow(c, 0, 0, 540, led, 0.65)
        box(c, 0, 0, 503, 503, 18, led, mint, 4)
      })
      const base = 72 + lift * 0.5
      rims(530, 530, base, 12, '#185634', shadow, bright)
      plane(base + 4, () => {
        box(c, 0, 0, 477, 477, 15, '#32ad56', mint, 5)
        glow(c, 0, 0, 530, led, 0.5)
      })
      rims(550, 550, roof, 53, '#0c1714', '#12241e', '#719b80')
      for (let i = 0; i < 4; i++)
        plane(roof, () => {
          c.rotate((PI / 2) * i)
          for (let j = 0; j < 30; j++) {
            const x = pinX[j]!
            const on = fract(t * 0.57 + i * 0.32 + j / 30) < 0.16
            box(c, x, 263, 8, 12, 1, on ? mint : '#568568')
          }
        })
      plane(roof + 2, () => {
        const g = c.createLinearGradient(-231, -246, 243, 224)
        g.addColorStop(0, '#2b4537')
        g.addColorStop(0.53, '#0b1514')
        g.addColorStop(0.93, '#162821')
        g.addColorStop(1, '#284337')
        box(c, 0, 0, 493, 493, 18, g, '#537860', 3)
        box(c, 0, 0, 455, 455, 11, '#091715', bright, 5)
        box(c, 0, 0, 437, 437, 9, '#0c1b17', trace, 1.8)
        layer(c, (1 - opening) * (1 - unfold), () => {
          const filled = days.length * arrive(since, 0, 1.5)
          for (const { x, y, day, fill } of dots)
            box(c, x, y, unit * 0.77, unit * 0.77, 3, day.index < filled ? fill : '#163029')
        })
        layer(c, opening, () => {
          for (let i = -5; i <= 5; i++)
            for (let j = -5; j <= 5; j++)
              if (Math.abs(i) >= 4 || Math.abs(j) >= 4)
                box(c, i * 37, j * 37, 21, 21, 3, (i + j) % 3 ? '#153022' : rail)
          glow(c, 0, 0, 255, led, 0.32 + pulse * 0.28)
          c.save()
          c.translate(-128, -128)
          c.scale(16, 16)
          c.shadowColor = bright
          c.shadowBlur = 23
          c.fillStyle = mint
          c.fill(branch)
          c.restore()
        })
        c.save()
        c.beginPath()
        c.roundRect(-220, -220, 440, 440, 12)
        c.clip()
        c.translate(fract(t * 0.36) * 1200 - 600, 0)
        c.rotate(-0.5)
        const light = c.createLinearGradient(-80, 0, 80, 0)
        light.addColorStop(0, ink + '00')
        light.addColorStop(0.6, ink + '14')
        light.addColorStop(1, ink + '00')
        c.fillStyle = light
        c.fillRect(-80, -600, 160, 1200)
        c.restore()
      })
    })
    if (!unfold) return
    layer(c, Math.min(1, unfold * 4), () => {
      glow(c, 540, 1290, 601, trace, 0.42 * unfold)
      for (const dot of dots) {
        const { day } = dot
        const phase = ease(since, 2.83 + day.band * 0.1, 3.54 + day.band * 0.1)
        const left = 540 + (ca * dot.x - sa * dot.y) * mag
        const top = y - (roof + 2) * mag + (sa * dot.x + ca * dot.y) * mag * tilt
        const x = mix(left, day.x, phase)
        const vertical = mix(top, day.y + 69, phase)
        const size = mix(unit * 0.77, day.size, phase)
        const sweep = Math.abs((since - 3.55) * 1.12 - day.index / days.length)
        const lit = day.count && sweep < 0.055
        const fill = lit ? mint : day.count ? dot.fill : levels[0]!
        box(c, x, vertical, size, size, size * 0.18, fill)
        if (lit) glow(c, x, vertical, size * 1.43, bright, 0.42)
      }
    })
  }
}
