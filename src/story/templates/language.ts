import { names, type Family } from '../../calendar/evidence'
import {
  type Pen,
  box,
  line,
  mono,
  bright,
  led,
  mint,
  trace,
  rail,
  shadow,
  ink,
  disc,
  glow,
  fract,
  tau,
  polygon,
  sin,
} from './common'

function key(c: Pen, family: Family, pulse: number) {
  const face = family === 'ts' ? mint : bright
  box(c, 0, 7, 162, 158, 19, '#0a2215', trace, 5)
  c.translate(0, pulse * 7 - 6)
  box(c, 0, 0, 162, 152, 18, '#1d5d37', bright, 4)
  box(c, 0, -4, 146, 135, 13, face)
  for (let i = 0; i < 3; i++) box(c, -48 + i * 19, -48, 12, 6, 2, i === 0 ? trace : led)
  c.lineWidth = 3.6
  c.strokeStyle = shadow
  const code =
    names[family].length <= 3 ? names[family].toUpperCase() : family.toUpperCase().slice(0, 3)
  const y = code.length < 3 ? 39 : 28
  mono(c, code, 1, y, code.length < 3 ? 91 : 65, shadow)
  c.strokeText(code, 1, y)
}

function traces(c: Pen, t: number) {
  c.lineCap = 'round'
  for (const [index, tone] of [bright, mint].entries()) {
    c.rotate(Math.PI)
    c.beginPath()
    c.moveTo(-81, 21)
    c.lineTo(-81, -7)
    c.quadraticCurveTo(-81, -27, -59, -27)
    c.lineTo(31, -27)
    c.bezierCurveTo(60, -27, 60, -76, 31, -76)
    c.lineTo(-20, -76)
    c.lineWidth = 26
    c.strokeStyle = tone
    c.stroke()
    c.save()
    c.lineWidth = 6
    c.strokeStyle = index === 0 ? ink : led
    c.setLineDash([16, 243])
    c.lineDashOffset = -fract(t * 0.63 + index * 0.5) * 259
    c.stroke()
    c.restore()
    disc(c, -20, -76, 20, tone)
    disc(c, -20, -76, 8, rail)
    disc(c, -81, 21, 6, rail)
  }
}

function rotor(c: Pen, t: number, pulse: number) {
  c.save()
  c.rotate(0.42 * t)
  c.beginPath()
  for (let i = 0; i < 12; i++) {
    for (const [s, r] of [
      [0, 80],
      [0.16, 96],
      [0.56, 96],
      [0.72, 80],
    ] as const) {
      const a = ((i + s) * tau) / 12
      c.lineTo(r * Math.cos(a), r * Math.sin(a))
    }
  }
  c.closePath()
  c.fillStyle = bright
  c.fill()
  disc(c, 0, 0, 63, '#091d14')
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 3)
    disc(c, 0, 71, 5, rail)
  }
  c.restore()
  glow(c, 0, 0, 79, led, 0.32 + pulse * 0.21)
  mono(c, 'R', 0, 36, 100, mint)
  c.lineWidth = 3.5
  c.strokeStyle = mint
  c.strokeText('R', 0, 36)
}

function rush(c: Pen, t: number) {
  c.lineCap = 'round'
  for (const i of [-1, 0, 1]) {
    const x = -115 + fract(t * 1.75 + i * 0.43) * 22
    line(c, i === 0 ? mint : bright, 10, x, i * 23, x + 22 + (i === 0 ? 8 : 0), i * 23)
  }
  c.transform(1, 0, -0.18, 1, 24, 0)
  mono(c, 'GO', 0, 43, 126, mint)
  c.lineWidth = 6
  c.strokeStyle = mint
  c.strokeText('GO', 0, 43)
}

function prism(c: Pen, t: number, pulse: number) {
  const top = -98 - pulse * 4
  c.beginPath()
  c.moveTo(0, top)
  c.bezierCurveTo(10, -46, 74, -16, 66, 33)
  c.bezierCurveTo(58, 102, -52, 110, -66, 36)
  c.quadraticCurveTo(-78, -21, 0, top)
  c.fillStyle = bright
  c.fill()
  c.clip()
  polygon(c, mint, 0, top, -72, 43, -14, 15)
  polygon(c, '#24894a', 0, top, -14, 15, 75, 53)
  polygon(c, led, -72, 43, 8, 100, -14, 15)
  polygon(c, trace, -14, 15, 8, 100, 75, 53)
  polygon(c, mint, -14, 15, 27, 63, 75, 53)
  const beam = fract(t * 0.8) * 264 - 132
  line(c, '#ecfff791', 13, -80, beam + 25, 80, beam - 25)
}

function blocks(c: Pen, t: number, pulse: number) {
  for (let i = 0; i < 3; i++) {
    const y = 43 - i * 49 - 8 * sin(4 * t + i) - pulse * 3 * i
    polygon(c, i === 2 ? mint : bright, -80, y, 0, y - 38, 80, y, 0, y + 38)
    polygon(c, trace, -80, y, 0, y + 38, 0, y + 55, -80, y + 17)
    polygon(c, led, 80, y, 0, y + 38, 0, y + 55, 80, y + 17)
  }
  line(c, shadow, 11, -27, -51, -40, -58, -27, -65)
  line(c, shadow, 11, 27, -51, 40, -58, 27, -65)
}

export function language(c: Pen, family: Family, radius: number, t: number, pulse: number) {
  c.save()
  c.textBaseline = 'alphabetic'
  c.scale(radius / 100, radius / 100)
  switch (family) {
    case 'python':
      traces(c, t)
      break
    case 'rust':
      rotor(c, t, pulse)
      break
    case 'go':
      rush(c, t)
      break
    case 'ex':
      prism(c, t, pulse)
      break
    case 'tf':
      blocks(c, t, pulse)
      break
    case 'sh':
      box(c, 0, 0, 184, 141, 23, shadow, bright, 8)
      line(c, mint, 14, -58, -32, -21, 0, -58, 32)
      line(c, pulse > 0.5 ? mint : bright, 12, 0, 32, 55, 32)
      break
    default:
      key(c, family, pulse)
  }
  c.restore()
}
