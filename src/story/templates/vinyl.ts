import { ease } from '../timeline'
import { disc, layer, polygon, stroke, tau, type, type Pen, type Art } from './stage'

export const vinylInk = '#251525',
  vinylAccent = '#ad281d'
const cream = '#fff1cc',
  orange = '#fc5e27',
  plum = '#53153b',
  pink = '#ffacc8',
  black = '#170f1b'

function arm(c: Pen, angle: number) {
  const metal = c.createLinearGradient(-17, 0, 19, 0)
  metal.addColorStop(0, '#554755')
  metal.addColorStop(0.31, '#a7a1a1')
  metal.addColorStop(0.54, '#fffcec')
  metal.addColorStop(0.77, '#aba5a2')
  metal.addColorStop(1, '#53444c')
  c.save()
  c.rotate(angle)
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(0, -113)
  c.lineTo(0, 249)
  c.quadraticCurveTo(0, 300, -53, 327)
  c.lineTo(-122, 365)
  stroke(c, black, 44)
  stroke(c, metal, 30)
  c.save()
  c.translate(-109, 361)
  c.rotate(0.89)
  c.fillStyle = black
  c.beginPath()
  c.roundRect(-37, -40, 74, 138, 12)
  c.fill()
  c.fillStyle = '#403442'
  c.fillRect(-29, -34, 58, 86)
  c.fillStyle = orange
  c.fillRect(-31, 50, 62, 37)
  disc(c, -15, -8, 7, cream)
  disc(c, 15, -8, 7, cream)
  c.restore()
  c.fillStyle = black
  c.fillRect(-43, -138, 86, 92)
  c.fillStyle = metal
  c.fillRect(-37, -132, 74, 80)
  for (let i = 0; i < 7; i++) {
    c.fillStyle = '#231d2766'
    c.fillRect(-37, -127 + i * 11, 74, 3)
  }
  disc(c, 0, 0, 69, black)
  disc(c, 0, 0, 53, metal)
  disc(c, 0, 0, 40, '#352c3a')
  disc(c, 0, 0, 27, metal)
  c.restore()
}

export const vinyl: Art = (c, story) => {
  const shine = c.createConicGradient(0, 0, 0)
  for (let i = 0; i < 2; i++) {
    for (const [pos, color] of [
      [0, '#170d1d00'],
      [0.13, '#bbabb540'],
      [0.19, '#fff1ce78'],
      [0.24, '#bbabb517'],
      [0.35, '#26173318'],
      [0.7, '#10061a13'],
      [0.79, '#ccdad434'],
      [1, '#170d1d00'],
    ] as const)
      shine.addColorStop((i + pos) / 2, color)
  }
  const highlights = story.highlights.flatMap((group) => group.cells)
  const days = story.days.filter((d) => d.count)
  const tracks = days.map((day, i) => ({
    angle: (i * tau) / days.length,
    level: day.level,
    r: 153 + (211 * (i + 0.5)) / days.length,
    highlight: highlights.includes(day),
    streak: story.run.includes(day),
  }))
  return ({ t, beat, pulse }) => {
    c.fillStyle = '#ffdfac'
    c.fillRect(0, 0, 1080, 1920)
    const intro = 1 - ease(t, 1.92, 2.98)
    const calendar = ease(t, 2.06, 3.42) - ease(t, 5.12, 6.04)
    const split = ease(t, 5.24, 6.34) - ease(t, 8.34, 9.31)
    const scratch = ease(t, 8.38, 9.38) - ease(t, 11.35, 12.18)
    const drop = ease(t, 11.37, 12.68)
    const groove = beat * 0.5 + Math.sin(t * 3.2) * scratch * 0.8
    const cx = 481 + 60 * calendar + 66 * intro + 45 * drop
    const cy = 1331 + 96 * intro - 41 * calendar + 75 * scratch
    c.save()
    c.translate(540, 1326)
    c.rotate(-0.135 + 0.095 * Math.sin(t * 0.8))
    const bands = [pink, orange, plum, orange, pink, plum]
    for (let i = 0; i < bands.length; i++) {
      c.fillStyle = bands[i]!
      c.fillRect(-860, -359 + 116 * i, 1720, 117)
    }
    c.restore()
    for (let i = 0; i < 52; i++) {
      const x = 22 * i - 14
      const h = 4 + story.days[(i + Math.floor(t * 5)) % story.days.length]!.level * 6
      const wave = h * (0.93 + 0.12 * Math.sin(i + beat * 3))
      c.fillStyle = plum
      c.fillRect(x, 1804 - wave, 11, 2 * wave)
    }
    function record(x: number, y: number, scale: number, bSide: boolean) {
      if (scale <= 0) return
      c.save()
      c.translate(x, y)
      c.scale(scale, scale)
      disc(c, 10, 23, 403, '#53153473')
      disc(c, 0, 0, 407, black)
      disc(c, 0, 0, 393, '#383039')
      disc(c, 0, 0, 389, '#12111e')
      const rotation = t * tau * (5 / 9) + scratch * (0.63 * Math.sin(t * 7) - 1.2)
      c.save()
      c.rotate(bSide ? -rotation : rotation)
      for (let i = 1; i <= 79; i++) {
        c.beginPath()
        c.arc(0, 0, 149 + i * 2.93, 0, tau)
        stroke(c, i % 9 === 0 ? '#635269' : '#393443', i % 9 === 0 ? 2 : 1.23)
      }
      for (const track of tracks) {
        const { r, level, angle, streak, highlight } = track
        const selected = (highlight && split > 0.2) || (streak && scratch > 0.3)
        c.beginPath()
        c.arc(0, 0, r, angle, angle + 0.28 + 0.13 * level)
        stroke(c, selected ? cream : '#dfa2bd71', selected ? 2.75 : 1.13)
      }
      disc(c, 0, 0, 149, black)
      disc(c, 0, 0, 140, bSide ? pink : orange)
      c.save()
      c.beginPath()
      c.arc(0, 0, 140, 0, tau)
      c.clip()
      c.fillStyle = bSide ? orange : pink
      c.fillRect(-144, -23, 288, 165)
      c.fillStyle = plum
      c.fillRect(-144, 26, 288, 8)
      c.fillRect(-144, 42, 288, 5)
      for (let i = 0; i < 9; i++) {
        c.fillRect(-135 + i * 32, -29, 16, 33)
      }
      c.restore()
      type(c, story.year, 0, -62, 176, 55, 'StoryCondensed', black)
      type(c, bSide ? 'B' : 'A', 0, 105, 152, 48, 'StoryCondensed', plum)
      disc(c, 0, 0, 20, cream)
      disc(c, 0, 0, 11, black)
      c.restore()
      c.save()
      c.rotate(-0.52 + 0.17 * Math.sin(groove))
      c.beginPath()
      c.arc(0, 0, 389, 0, tau)
      c.arc(0, 0, 146, 0, tau, true)
      c.fillStyle = shine
      c.fill()
      c.restore()
      for (const track of tracks) {
        const { angle, level } = track
        const a = angle + 0.38 * t
        const amp = 1 + 0.26 * Math.sin(beat * Math.PI + angle * 5) + 0.34 * pulse
        const radius = 413 + (4 + level * 14) * amp * (calendar + drop)
        c.beginPath()
        c.moveTo(Math.cos(a) * 399, Math.sin(a) * 399)
        c.lineTo(Math.cos(a) * radius, Math.sin(a) * radius)
        stroke(c, level < 3 ? black : plum, 4.4)
      }
      c.restore()
    }
    record(
      cx - 202 * split,
      cy - 104 * split,
      1 + 0.25 * intro - 0.13 * calendar - 0.32 * split + 0.12 * scratch + 0.015 * pulse,
      false,
    )
    record(777, 1432, 0.69 * split, true)
    layer(c, 1 - Math.max(calendar, split), () => {
      const angle = 0.05 + 0.04 * Math.sin(t * 1.6) + 0.159 * scratch - 0.24 * intro + 0.11 * drop
      c.translate(931, 1028 + 110 * intro)
      c.save()
      c.translate(11, 18)
      c.rotate(angle)
      polygon(c, '#160c1a5e', -37, -42, 43, -42, 25, 301, -114, 407, -145, 369, -19, 259)
      c.restore()
      arm(c, angle)
    })
  }
}
