import {
  label,
  type Pen,
  type Shot,
  box,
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
  shadow,
  ring,
  arc,
} from './common'
import { format, type EditedStory } from '../angles'
import type { Story } from '../compose'
import { mondayFirst } from './stage'

export function radar(c: Pen, story: Story | EditedStory, activePairs?: readonly boolean[]) {
  const edit = 'edit' in story ? story.edit : undefined
  const active = story.days.filter((d) => d.count)
  const weekdays = Array<number>(7).fill(0)
  for (const day of active) weekdays[day.weekday]!++
  const bins = mondayFirst(edit?.marks.bins ?? weekdays)
  const peak = Math.max(...bins)
  const dense = peak > 99
  const labels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  const hot = bins.filter((n) => n === peak).length === 1 ? bins.indexOf(peak) : -1
  const phi = (d: number) => -PI / 2 + ((d - hot) * tau) / 7
  const dotData = bins.flatMap((n, d) =>
    Array.from({ length: dense ? 0 : n }, (_, j) => {
      const rr = 104 + Math.floor(j / 9) * 18
      const angle = phi(d) + ((j % 9) - 4) * 0.079 + (Math.floor(j / 9) % 2) * 0.016
      return { rr, angle, d, j }
    }),
  )
  const clouds: [number, number][] = Array.from({ length: 9 }, (_, i) => [
    tau * noise(i + 28),
    68 + 179 * noise(i + 44),
  ])
  return ({ t, since, beat, pulse, scene }: Shot) => {
    const weekends = scene === 2 ? activePairs : undefined
    const scan = tau * (beat * 0.24) - PI * 0.43
    const choose = hot === -1 ? 0 : ease(t, 8.85, 9.45) - ease(t, 11.34, 11.9)
    const show = ease(t, 5.22, 5.8) - ease(t, 11.46, 12.25)
    const live = ease(t, 2.48, 3.04) - ease(t, 5.32, 5.87)
    const end = ease(t, 11.45, 12.34)
    const rot = (1 - ease(t, 0.0, 1.09)) * -0.34 + 0.25 * sin(t * 0.77) * (1 - show)
    const size = 1 + 0.055 * choose + 0.046 * end + 0.02 * cos(0.6 * t) + 0.005 * pulse
    c.translate(540, 1331 - 21 * choose)
    c.scale(size, size)
    glow(c, 0, 0, 660, '#156a39', 0.58)
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 30; i++) {
        const x = side * (451 + 14 * Math.floor(noise(i + 35) * 3))
        const y = -310 + i * 21
        line(c, i % 5 ? '#285442' : trace, 2, x, y, x + side * (i % 5 ? 9 : 27), y)
        if (i % 5 === 0) disc(c, x - 20 * side, y, 3, i % 10 === 0 ? led : trace)
      }
    }
    ring(c, 0, 0, 417, rail, 2)
    ring(c, 0, 0, 425, '#24553b', 1.4)
    for (let i = 0; i < 12; i++)
      arc(
        c,
        0,
        0,
        417,
        t * 0.16 + (i * tau) / 12,
        t * 0.16 + (i * tau) / 12 + 0.15,
        i % 4 ? trace : mint,
        i % 4 ? 3 : 6,
      )
    disc(c, 0, 0, 407, shadow)
    const metal = c.createLinearGradient(-300, -330, 266, 355)
    metal.addColorStop(0, '#648174')
    metal.addColorStop(0.16, '#122421')
    metal.addColorStop(0.39, '#0c1418')
    metal.addColorStop(0.7, '#445b52')
    metal.addColorStop(0.94, '#14261f')
    metal.addColorStop(1, '#46524e')
    c.beginPath()
    c.arc(0, 0, 402, 0, tau)
    c.fillStyle = metal
    c.fill()
    disc(c, 0, 0, 389, '#0b1517')
    ring(c, 0, 0, 383, '#364c44', 2)
    const plate = c.createRadialGradient(-78, -178, 20, 0, 0, 368)
    plate.addColorStop(0, '#113d25')
    plate.addColorStop(0.75, '#071c15')
    plate.addColorStop(1, '#020b0d')
    c.beginPath()
    c.arc(0, 0, 311, 0, tau)
    c.fillStyle = plate
    c.fill()
    ring(c, 0, 0, 311, trace, 4)
    ring(c, 0, 0, 319, '#315140', 2)
    for (let i = 0; i < 140; i++) {
      const a = (i * tau) / 140 + rot - PI / 2
      const r = i % 5 ? 365 : 356
      line(
        c,
        i % 5 ? '#466656' : i % 20 ? led : mint,
        i % 5 ? 2 : 4,
        r * cos(a),
        r * sin(a),
        378 * cos(a),
        378 * sin(a),
      )
    }
    for (let i = 1; i <= 5; i++) ring(c, 0, 0, 60 * i, '#25613d', 1.9)
    if (!weekends)
      for (let i = 0; i < 7; i++) {
        const a = phi(i) + rot
        const angle = a + PI / 7
        const on = i === hot && choose > 0.1
        line(c, show > 0.4 ? trace : '#244736', 1.5, 0, 0, 307 * cos(angle), 307 * sin(angle))
        if (on) {
          arc(c, 0, 0, 313, angle - tau / 7 + 0.02, angle - 0.02, bright, 6)
          glow(c, 0, -280, 136, bright, choose * 0.32)
        }
        mono(
          c,
          labels[i]!,
          338 * cos(a),
          338 * sin(a) + 9,
          26,
          on ? mint : show > 0.4 ? ink : '#8eae9b',
        )
      }
    c.save()
    c.beginPath()
    c.arc(0, 0, 307, 0, tau)
    c.clip()
    for (let y = -304; y < 305; y += 6) line(c, '#00000031', 2, -310, y, 310, y)
    const photo = c.createConicGradient(scan, 0, 0)
    photo.addColorStop(0, bright + '00')
    photo.addColorStop(0.73, bright + '00')
    photo.addColorStop(0.93, led + '31')
    photo.addColorStop(1, bright + '99')
    c.fillStyle = photo
    c.fillRect(-311, -311, 622, 622)
    layer(c, 1 - Math.max(live, show, end), () => {
      for (const [angle, r] of clouds) {
        const x = r * cos(angle),
          y = r * sin(angle)
        const q = 1 - fract((scan - angle) / tau)
        glow(c, x, y, 54, led, 0.32 + q * 0.6)
        disc(c, x, y, 5 + 6 * q, bright)
        ring(
          c,
          x,
          y,
          16 + 36 * (1 - q),
          mint +
            Math.floor(q * 235 + 12)
              .toString(16)
              .padStart(2, '0'),
          2.6,
        )
        disc(c, x, y, 4, mint)
      }
      const r = 156 + sin(0.86 * t) * 22
      const a = t * 0.19 - 0.94
      const x = r * cos(a),
        y = r * sin(a)
      ring(c, x, y, 39, mint, 2)
      line(c, mint, 3, x - 55, y, x - 26, y)
      line(c, mint, 3, x + 26, y, x + 55, y)
      line(c, mint, 3, x, y - 55, x, y - 26)
      line(c, mint, 3, x, y + 26, x, y + 55)
      glow(c, x, y, 70, bright, 0.68)
      disc(c, x, y, 13, ink)
    })
    layer(c, live, () => {
      const shown = arrive(t, 2.81, 3.68)
      for (let j = 0; j < active.length; j++) {
        const a = j * 2.39996323 + 0.26 * t,
          r = 16 + 269 * Math.sqrt((j + 0.5) / active.length)
        const x = cos(a) * r,
          y = sin(a) * r
        const on = (j + 0.1) / active.length <= shown
        box(c, x, y, 14, 14, 3, on ? (active[j]!.level > 1 ? mint : led) : rail)
      }
    })
    if (weekends) {
      const n = weekends.length
      const revealed = Math.ceil(n * arrive(since, 0, 1.08))
      let count = 0
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n - PI / 2
        const on = i < revealed && weekends[i]
        const hot = 1 - fract((scan - a) / tau)
        const size = on ? 11 : 9
        const r = 262
        const x = r * cos(a),
          y = r * sin(a)
        if (on) {
          count++
          line(c, trace, 4, 96 * cos(a), 96 * sin(a), x, y)
          glow(c, x, y, 38, bright, 0.5 + 0.43 * hot)
          disc(c, x, y, size, hot > 0.76 ? ink : bright)
          disc(c, x, y, 6, mint)
          const length = 154 + 29 * hot
          line(c, led, 6, length * cos(a), length * sin(a), 239 * cos(a), 239 * sin(a))
        } else ring(c, x, y, size, '#5b7866', 3)
      }
      disc(c, 0, 0, 103, shadow)
      ring(c, 0, 0, 102, led, 3)
      mono(c, String(count), 0, 28, 86, mint)
    } else
      layer(c, show, () => {
        const progress = arrive(t, 5.58, 6.52)
        const winner = arrive(t, 8.85, 9.74)
        if (dense) {
          for (const [index, n] of bins.entries()) {
            const angle = phi(index)
            arc(
              c,
              0,
              0,
              89 + ((195 * n) / peak) * progress,
              angle - 0.37,
              angle + 0.37,
              index === hot ? mint : led,
              14,
            )
          }
        }
        let i = 0
        for (const { rr, angle, d, j } of dotData) {
          const x = rr * cos(angle),
            y = rr * sin(angle),
            lit = i++ < dotData.length * progress
          const size = 3.75 + rr / 240
          const r = d === hot ? size + 1.4 * choose : size
          const col = !lit
            ? rail
            : d === hot && j < bins[hot]! * winner
              ? mint
              : choose > 0.3
                ? '#1c5032'
                : bright
          disc(c, x, y, r, col)
        }
        disc(c, 0, 0, 65, shadow)
        ring(c, 0, 0, 65, led, 3)
        mono(
          c,
          choose > 0.4 ? labels[hot]! : edit?.kind === 'repair' ? 'FIX' : 'DAY',
          0,
          12,
          35,
          mint,
        )
      })
    layer(c, end, () => {
      for (const [angle, r] of clouds) {
        disc(c, r * cos(angle), r * sin(angle), 5, trace)
      }
      const rr = fract(beat * 0.5)
      ring(c, 0, 0, 151 + rr * 149, rail, 6)
      ring(c, 0, 0, 152, led, 3)
      glow(c, 0, 0, 208, led, 0.55)
      c.lineCap = 'round'
      line(c, mint, 29, -81, 0, -22, 61, 91, -65)
    })
    const axis = weekends ? 105 : show > 0.6 ? 72 : 8
    layer(c, 1 - 0.72 * end, () => {
      line(c, bright, 7, axis * cos(scan), axis * sin(scan), 306 * cos(scan), 306 * sin(scan))
      line(c, mint, 2, axis * cos(scan), axis * sin(scan), 306 * cos(scan), 306 * sin(scan))
      glow(c, 298 * cos(scan), 298 * sin(scan), 58, bright, 0.83)
    })
    if (show < 0.4 && end < 0.4) disc(c, 0, 0, 9, mint)
    c.restore()
  }
}

const bug = [
  '00100000100',
  '00010001000',
  '00111111100',
  '10011111001',
  '01111011110',
  '00111011100',
  '11111011111',
  '00111011100',
  '01111011110',
  '10111011101',
  '00011011000',
]

export function patrol(c: Pen, story: EditedStory) {
  const scan = radar(c, story)
  const { fix, hotfix, peak } = story.edit.marks.fixes!
  return (shot: Shot) => {
    const { since, beat, pulse } = shot
    c.save()
    c.translate(540, peak ? 1121 : 1168)
    c.scale(0.67, 0.67)
    c.translate(-540, -1311)
    scan(shot)
    c.restore()
    layer(c, arrive(since, 0.13, 0.57), () => {
      c.translate(540, (peak ? 1121 : 1168) + Math.sin(beat * 1.3) * 7)
      disc(c, 0, 0, 127, shadow)
      ring(c, 0, 0, 126, led, 4)
      glow(c, 0, 0, 143, trace, 0.54)
      const blink = Math.floor(beat) % 2
      for (const [i, row] of bug.entries())
        for (const [j, pixel] of [...row].entries()) {
          if (pixel === '0') continue
          const foot = (j === 0 || j === 10) && i >= 3
          const y = (i - 5) * 15 + (foot ? (blink ? 5 : -5) : 0)
          box(
            c,
            (j - 5) * 15,
            y,
            14,
            14,
            2,
            i <= 2 || Math.abs(((beat * 3) % 12) - i) < 1 ? mint : bright,
          )
        }
      ring(c, 0, 0, 132 + 6 * pulse, rail, 3)
    })
    const y = peak ? 1507 : 1561
    for (const [i, n] of [fix, hotfix].entries()) {
      layer(c, arrive(since, 0.39 + 0.13 * i, 1.1 + 0.13 * i), () => {
        const x = 324 + i * 432
        box(c, x, y, 407, 118, 26, '#10251a', '#396548', 3)
        label(
          c,
          (i ? 'hotfix: ' : 'fix: ') + format(n),
          x,
          y + 20,
          61,
          727,
          i ? ink : mint,
          'center',
          365,
          -0.032,
        )
      })
    }
    if (peak) layer(c, arrive(since, 0.87, 1.44), () => label(c, peak, 540, 1663, 61, 650, ink))
  }
}
