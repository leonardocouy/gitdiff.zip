import { arrive, ease, mix } from '../timeline'
import { disc, halo, layer, noise, stroke, tau, type Art, type Pen } from './stage'

const { sqrt, cos, sin } = Math
export const orbitInk = '#f2f3ff',
  orbitAccent = '#acbaff'

function nova(c: Pen, x: number, y: number, r: number, tint: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.fillStyle = tint
  c.beginPath()
  for (let i = 0; i < 4; i++) {
    c.moveTo(0, 0)
    c.lineTo(0, -1)
    c.bezierCurveTo(0.08, -0.16, 0.16, -0.08, 1, 0)
    c.fill()
    c.rotate(tau / 4)
  }
  disc(c, 0, 0, 0.135, '#fffaff')
  c.restore()
}

function orbitLine(c: Pen, r: number, thickness: number, color: string, front: boolean) {
  c.beginPath()
  c.ellipse(0, 0, r, r * 0.272, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
  stroke(c, color, thickness)
}

export const orbit: Art = (c, story) => {
  const ids = story.highlights.flatMap((h) => h.cells.map((day) => day.index))
  const active = story.days.filter((d) => d.count > 0)
  const stars = active.map((day, i) => {
    const v = (i + 0.5) / active.length
    const y = 2 * v - 1
    const h = sqrt(1 - y * y)
    return {
      y,
      h,
      phase: i * 2.399963,
      level: day.level,
      v,
      i,
      highlight: ids.includes(day.index),
      streak: story.run.includes(day),
    }
  })
  const sky = c.createLinearGradient(0, 0, 0, 1920)
  sky.addColorStop(0, '#04051a')
  sky.addColorStop(0.52, '#110f38')
  sky.addColorStop(1, '#040417')
  const atmosphere = c.createRadialGradient(-72, -65, 45, 0, 0, 352)
  atmosphere.addColorStop(0, '#110d2e')
  atmosphere.addColorStop(0.51, '#161250')
  atmosphere.addColorStop(0.82, '#322780')
  atmosphere.addColorStop(0.94, '#6655d3')
  atmosphere.addColorStop(0.99, '#c8c7ff')
  atmosphere.addColorStop(1, '#9d90ff')
  const rim = c.createLinearGradient(-210, -260, 255, 336)
  rim.addColorStop(0, '#0d092e0a')
  rim.addColorStop(0.3, '#08062455')
  rim.addColorStop(0.9, '#020622ed')
  const starColors = ['', '#9998ff', '#a5cbff', '#e5faff', '#fffccd']
  return ({ t, pulse }) => {
    c.fillStyle = sky
    c.fillRect(0, 0, 1080, 1920)
    const stage = ease(t, 1.86, 3.32)
    const focus = ease(t, 5.5, 6.42) - ease(t, 8.48, 9.36)
    const spin = ease(t, 8.64, 9.49) - ease(t, 11.3, 12.37)
    const finale = ease(t, 11.33, 12.72)
    const turn = -0.42 + 0.075 * sin(0.95 * t) + 0.39 * focus - 0.22 * spin
    const light = 246 + 48 * sin(t * 0.44)
    halo(c, light, 1140, 810, '#5145e096')
    halo(c, 949, 1260, 620, '#aa41fc4e')
    for (let i = 0; i < 390; i++) {
      const x = (noise(i) * 1080 + t * (2 + (i % 7))) % 1080
      const y = noise(450 + i) * 1980 - 10 * t
      const size = noise(i + 2000) ** 3
      c.globalAlpha = (0.42 + 0.33 * sin(i + 1.8 * t)) * (y > 830 ? 1 : 0.52)
      if (i % 27 === 0) nova(c, x, y, 10 + 8 * size, '#fff8ea')
      else disc(c, x, y, 0.8 + size * 2, '#dddfff')
    }
    c.globalAlpha = 1
    c.save()
    c.translate(540, 1288 + 15 * sin(t * 0.74))
    c.rotate(turn)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 520; i++) {
      const angle = i * 0.06 + t * 0.32
      const r = 470 + noise(i + 14) * 340
      const size = noise(i + 701)
      disc(
        c,
        cos(angle) * r,
        sin(angle) * r * 0.29 + (noise(i + 111) - 0.5) * 154 * size,
        1 + size ** 3 * 3.9,
        i % 3 ? '#6765e883' : '#bba9efaa',
      )
    }
    c.globalCompositeOperation = 'source-over'
    const size = mix(0.39, 1, stage) - 0.28 * focus - 0.18 * spin + 0.016 * pulse
    const radius = 350 * size
    function rings(front: boolean) {
      for (const [i, r] of [397, 428, 445, 483, 517, 561, 636].entries()) {
        const main = i === 2
        const color = main ? '#ece1ff' : i === 5 ? '#8c78e488' : '#a48df780'
        const path = r * (1 + 0.025 * sin(t + i))
        orbitLine(c, path, main ? 4 : 1.7, color, front)
        if (main) {
          orbitLine(c, path - 10, 9, '#afa2ff40', front)
          orbitLine(c, path + 14, 13, '#9588fa30', front)
        }
        const angle = t * (0.87 + i * 0.145) + i * 1.77 + finale * 2.9
        if (sin(angle) > 0 === front) {
          const x = cos(angle) * path,
            y = sin(angle) * path * 0.272
          halo(c, x, y, 57 + i * 3, main ? '#ffc661be' : '#bd90ff8e')
          disc(c, x, y, 3.6 + i * 0.96, main ? '#ffebac' : '#f3f8ff')
          if (i % 2 === 0) nova(c, x, y, 26, '#fffde8')
        }
      }
    }
    layer(c, 0.5 + 0.5 * stage, () => rings(false))
    halo(c, 0, 0, radius + 137, '#7b66ff')
    c.save()
    c.scale(size, size)
    disc(c, 0, 0, 351, atmosphere)
    disc(c, 0, 0, 350, rim)
    c.beginPath()
    c.arc(0, 0, 348, 0, tau)
    c.clip()
    for (let j = -5; j <= 5; j++) {
      const y = 59 * j
      const r = sqrt(349 ** 2 - y * y)
      c.beginPath()
      c.ellipse(0, y, r, 0.26 * r, 0, 0, tau)
      stroke(c, '#b7c6ff29', 1.1)
    }
    for (let k = 0; k < 7; k++) {
      c.beginPath()
      c.ellipse(0, 0, 349 * Math.abs(sin(t * 0.37 + (k * Math.PI) / 7)), 350, 0, 0, tau)
      stroke(c, '#a7baff25', 1.4)
    }
    c.restore()
    layer(c, 1 - stage, () => {
      const r = (1 + 0.09 * pulse) * 128
      halo(c, 0, 0, r * 2, '#e597ffc9')
      halo(c, 0, 0, r, '#ffeed6')
      nova(c, 0, 0, r * 1.21, '#fffbea')
    })
    for (const star of stars) {
      const { i, v, h, phase, level, highlight, streak } = star
      const reveal = arrive(t, 2.65 + v * 1.34, 3.14 + v * 1.34)
      if (!reveal) continue
      const azimuth = phase + 0.56 * t + 1.53 * stage + 1.1 * finale
      const z = h * sin(azimuth)
      const r = radius + 11 + (1 - reveal) * 146
      let x = r * h * cos(azimuth),
        y = r * star.y
      const spinAngle = v * tau * 1.89 + 3.2 * t
      if (highlight && focus) {
        const side = i % 2 ? 1 : -1
        x = mix(x, side * 272 + 120 * cos(i + 1.82 * t), focus)
        y = mix(y, side * 177 + 122 * sin(i * 5.1 + 1.82 * t), focus)
      }
      if (streak && spin) {
        x = mix(x, cos(spinAngle) * (379 + 34 * sin(phase)), spin)
        y = mix(y, sin(spinAngle) * 294, spin)
      }
      const accented = !!((highlight && focus) || (streak && spin))
      const scale = (2 + level * 1.68) * (1 + 0.4 * z) * reveal
      c.globalAlpha = (z > 0 || accented ? 0.99 : 0.27) * (accented ? 1 : 1 - 0.72 * (focus + spin))
      const col = accented ? '#ffdc86' : starColors[level]!
      disc(c, x, y, scale * 2.15, col + '2b')
      disc(c, x, y, scale, col)
      if ((level >= 3 && i % 3 === 0) || accented) {
        const flare = scale * (3 + sin(t * 3 + i))
        halo(c, x, y, flare * 1.33, col + '66')
        nova(c, x, y, flare, '#fffce4')
      }
    }
    c.globalAlpha = 1
    rings(true)
    for (const side of [-1, 1]) {
      const azimuth = t * 1.57 + side * 1.56
      const x = cos(azimuth) * 461,
        y = sin(azimuth) * 257
      const power = 35 + (1 + sin(t * 2 + side)) * 16 + 42 * finale
      halo(c, x, y, power * 1.85, side === 1 ? '#ffa663d2' : '#89e4fff0')
      nova(c, x, y, power, '#f9fcff')
    }
    c.restore()
  }
}
