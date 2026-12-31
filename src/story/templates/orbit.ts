import {
  type Pen,
  type Shot,
  glow,
  PI,
  trace,
  mint,
  fract,
  noise,
  tau,
  arrive,
  ease,
  layer,
  ink,
  led,
  disc,
  bright,
  sin,
  cos,
  ring,
  arc,
  sqrt,
  pow,
  star,
  stroke,
  min,
} from './common'
import type { EditedStory } from '../angles'
type Position = [number, number, number]

function lattice(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / n,
      a = tau * 0.38196601125 * i
    const w = sqrt(1 - z * z)
    return [w * cos(a), z, w * sin(a)] as Position
  })
}

export function orbit(c: Pen, story: EditedStory, projectsCount?: number) {
  const days = lattice(story.summary.active)
  const first = projectsCount ?? story.edit.marks.before
  const second = projectsCount ?? story.edit.marks.after
  const changes = lattice(first > 2000 ? 0 : first)
  const projects = lattice(second > 180 ? 0 : second)
  const field = lattice(3100)
  return ({ t, since, scene, pulse, beat }: Shot) => {
    const entering = ease(t, 0, 2)
    const open = ease(t, 8.75, 9.84)
    const zoom = ease(t, 5.52, 6.4) - open
    const r = 309 + 31 * entering + 94 * zoom - 29 * open + 1.9 * pulse
    const cy = 1321 + 25 * sin(0.72 * t) + 48 * zoom
    c.translate(540, cy)
    for (let i = 1; i <= 163; i++) {
      const x = 1140 * (fract(noise(i) + t * 0.005 * noise(i * 31)) - 0.5)
      const y = 1320 * (noise(i * 78) - 0.5)
      const power = pow(noise(i * 83), 4)
      if (power > 0.72 && i % 4 === 0) star(c, x, y, 10 + 6 * sin(t + i * 3), mint)
      else disc(c, x, y, 1 + 1.7 * power, power > 0.48 ? led : '#2a6846')
    }
    glow(c, 0, 0, r * 1.87, led, 0.42)
    const rot = t * 0.38 + 0.41 * entering + 0.33 * zoom - 0.25 * open
    const incline = 0.32 * sin(t * 0.38) - 0.18,
      spin = -0.36 - 0.09 * cos(t * 0.57)
    const ax = cos(incline),
      bx = sin(incline),
      ay = cos(rot),
      by = sin(rot),
      az = cos(spin),
      bz = sin(spin)
    const project = ([u, v, w]: Position, m = 1): Position => {
      const x = ay * u - by * w,
        z = by * u + ay * w
      const y = ax * v - bx * z
      return [(az * x - bz * y) * r * m, (az * y + bz * x) * r * m, ax * z + bx * v]
    }
    function belt(front: boolean) {
      for (let k = 0; k < 3; k++) {
        c.save()
        c.rotate([-0.39, 0.87, -0.75][k]! + 0.1 * sin(t * 0.57 + k))
        const rx = r * [1.71, 1.38, 1.44][k]!,
          ry = r * [0.293, 0.49, 0.65][k]!
        c.beginPath()
        c.ellipse(0, 0, rx, ry, 0, front ? 0 : PI, front ? PI : tau)
        if (k === 1) c.setLineDash([5, 10])
        stroke(c, front ? (k === 0 ? bright : trace) : '#1e623d', k === 0 ? 3 : 1.4)
        c.setLineDash([])
        const u = (beat * 0.079 * (1 - 0.15 * k) + k * 0.349) % 1
        const a = tau * u
        for (let j = 50; j >= 0; j--) {
          const v = a - j * 0.011
          if (sin(v) >= 0 !== front) continue
          const x = cos(v) * rx,
            y = sin(v) * ry
          const radius = k === 0 ? 8 : 5
          if (j === 0) {
            glow(c, x, y, radius * 8, bright, 0.9)
            disc(c, x, y, radius * 1.42, mint)
            disc(c, x, y, radius * 0.74, ink)
            star(c, x, y, 3.7 * radius, ink)
          } else disc(c, x, y, radius * (1 - j / 51), j < 9 ? mint : j < 24 ? bright : trace)
        }
        c.restore()
      }
    }
    belt(false)
    const body = c.createRadialGradient(-0.29 * r, -0.42 * r, 2, 0, 0, r)
    body.addColorStop(0, '#18472d')
    body.addColorStop(0.71, '#091712')
    body.addColorStop(0.91, '#071812')
    body.addColorStop(0.967, '#0d4225')
    body.addColorStop(1, '#1e8244')
    disc(c, 0, 0, r, body)
    for (const point of field) {
      const [x, y, z] = project(point)
      if (z > 0) disc(c, x, y, 1 + 1.5 * z, z > 0.58 ? '#286541' : '#238039')
    }
    for (let n = -7; n <= 7; n++) {
      const phi = (n * PI) / 16
      c.beginPath()
      let on = false
      for (let i = 0; i <= 140; i++) {
        const a = (i * tau) / 140
        const [x, y, z] = project([cos(a) * cos(phi), sin(phi), sin(a) * cos(phi)])
        if (z > 0) {
          if (on) c.lineTo(x, y)
          else c.moveTo(x, y)
        }
        on = z > 0
      }
      stroke(c, n === 0 ? '#33734a' : '#1c4e31', n === 0 ? 2 : 1)
    }
    for (let n = 0; n < 24; n++) {
      const a = (n * PI) / 12
      c.beginPath()
      let on = false
      for (let i = -32; i <= 32; i++) {
        const phi = (i * PI) / 64
        const [x, y, z] = project([cos(a) * cos(phi), sin(phi), sin(a) * cos(phi)])
        if (z > 0) {
          if (on) c.lineTo(x, y)
          else c.moveTo(x, y)
        }
        on = z > 0
      }
      stroke(c, '#205d38', 1.28)
    }
    const mask = c.createRadialGradient(12, r * 0.44, 0, 12, r * 0.44, r * 1.1)
    mask.addColorStop(0, '#060b0fcc')
    mask.addColorStop(0.96, '#060b0f00')
    disc(c, 0, 0, r, mask)
    ring(c, 0, 0, r, bright, 3)
    arc(c, 0, 0, r + 2, -2.89, -0.92, mint, 4)
    arc(c, 0, 0, r + 10, -2.27, -0.69, led, 1.8)
    const traveling = scene === 1 ? days : changes
    if (scene === 1 || scene === 2) {
      const p = arrive(since, 0, 0.98)
      for (let i = 0; i < traveling.length * p; i++) {
        const [x, y, z] = project(traveling[i]!)
        if (z < 0) continue
        const moving = sin(i * 0.35 - t * 4)
        disc(
          c,
          x,
          y,
          (scene === 1 ? 6.4 : 4.1) * (0.55 + 0.59 * z),
          moving > 0.7 ? ink : moving > 0.3 ? mint : moving > -0.55 ? bright : trace,
        )
        if (moving > 0.9) glow(c, x, y, 28, bright, 0.44)
      }
    }
    const home = scene === 0 || scene >= 3
    const verts = projects.map((p) => project(p, 1.012))
    if (home) {
      for (let i = 0; i < verts.length; i++) {
        const [x, y, z] = verts[i]!
        const [xx, yy, zz] = verts[(i + 8) % verts.length]!
        if (z < 0 || zz < 0) continue
        const span = 1.39 + 0.25 * noise(i + 72),
          mx = (span * (x + xx)) / 2,
          my = (span * (y + yy)) / 2
        const q = fract(t * 0.52 + i * 0.19)
        const px = (1 - q) * (1 - q) * x + 2 * q * (1 - q) * mx + q * q * xx
        const py = (1 - q) * (1 - q) * y + 2 * q * (1 - q) * my + q * q * yy
        layer(c, min(1, z * 4, zz * 4), () => {
          c.beginPath()
          c.moveTo(x, y)
          c.quadraticCurveTo(mx, my, xx, yy)
          stroke(c, i % 3 === 0 ? bright : led, 2.7)
          disc(c, px, py, 3.8, mint)
        })
      }
      for (const [i, [x, y, z]] of verts.entries()) {
        if (z < 0) continue
        const a =
          (scene === 3
            ? arrive(
                since,
                Math.min(0.012, 1.15 / verts.length) * i,
                Math.min(0.012, 1.15 / verts.length) * i + 0.45,
              )
            : 1) * min(1, z * 9)
        const radius = (6 + 4 * z + 2.8 * sin(i + t * 3)) * a
        glow(c, x, y, 46, bright, 0.69 * a)
        disc(c, x, y, radius, mint)
        if (radius > 9.3) {
          ring(c, x, y, radius + 6, bright, 2)
          disc(c, x, y, 4.9, ink)
        }
      }
    }
    glow(c, -r * 0.58, -r * 0.81, 95, bright, 0.53)
    star(c, -r * 0.58, -r * 0.81, 32 + 10 * pulse, ink)
    belt(true)
  }
}
