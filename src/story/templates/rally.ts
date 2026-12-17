import { arrive, ease } from '../timeline'
import { disc, fract, halo, noise, polygon, tau, type, type Art, type Pen } from './stage'

export const rallyInk = '#fffbea',
  rallyAccent = '#ff583c'
const red = '#ff3720',
  night = '#0e1017',
  silver = '#c4c7cd'
const { sin, cos } = Math

function racer(c: Pen, year: string, brake: number, boost: number) {
  c.fillStyle = '#05070bcc'
  c.beginPath()
  c.ellipse(0, 125, 315, 60, 0, 0, tau)
  c.fill()
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.fillStyle = '#090b0c'
    c.beginPath()
    c.roundRect(177, 44, 91, 101, 13)
    c.fill()
    polygon(c, night, 167, -51, 201, -82, 248, -79, 247, -55, 204, -58, 184, -21)
    polygon(c, '#ff3522', 198, -76, 246, -82, 251, -54, 208, -59)
    c.restore()
  }
  polygon(
    c,
    '#a41016',
    -275,
    -17,
    -183,
    -71,
    -144,
    -138,
    144,
    -138,
    183,
    -71,
    275,
    -17,
    258,
    96,
    192,
    121,
    -192,
    121,
    -258,
    96,
  )
  polygon(
    c,
    '#ff4b2a',
    -275,
    -17,
    -192,
    -74,
    -154,
    -127,
    -123,
    -143,
    123,
    -143,
    154,
    -127,
    192,
    -74,
    275,
    -17,
    245,
    39,
    -245,
    39,
  )
  polygon(c, '#ffae74', -155, -124, -123, -143, 123, -143, 155, -124, 113, -135, -113, -135)
  polygon(c, night, -198, -42, -140, -127, 140, -127, 198, -42)
  polygon(c, '#403944', -175, -53, -135, -120, 122, -120, 15, -63)
  polygon(c, '#6e5963', -87, -117, 72, -117, -47, -65, -180, -59)
  polygon(c, '#fa3021', -270, 4, -206, -49, 206, -49, 270, 4)
  polygon(c, night, -270, -11, -150, -2, 150, -2, 270, -11, 243, 39, 130, 55, -130, 55, -243, 39)
  polygon(c, '#7f0f13', -231, 54, -138, 66, 138, 66, 231, 54, 207, 87, -207, 87)
  polygon(c, '#12151b', -207, 83, 207, 83, 157, 132, -157, 132)
  polygon(c, '#ffaf81', -267, -21, -210, -58, -116, -51, -213, -44)
  polygon(c, '#fff1dc', -19, -49, 19, -49, 19, -3, -19, -3)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    polygon(c, '#020309', 108, -18, 124, -101, 145, -101, 154, -18)
    polygon(c, '#49434c', 126, -90, 143, -90, 147, -20, 137, -20)
    polygon(c, '#ff462b', 124, 15, 249, 1, 235, 28, 105, 36)
    polygon(c, '#fff4b8', 137, 16, 246, 4, 239, 13, 134, 24)
    halo(c, 209, 18, 65 + brake * 34, '#ff4a2bca')
    c.fillStyle = '#403c47'
    for (let j = 0; j < 3; j++) c.fillRect(28 + j * 29, 90, 9, 43)
    disc(c, 142, 102, 22, silver)
    disc(c, 142, 102, 17, night)
    if (boost > 0.02) {
      halo(c, 142, 103, 54 * boost, '#ffc274')
      polygon(c, '#fd713e', 127, 104, 157, 104, 188, 103 + 151 * boost)
      polygon(c, '#fff7b8', 130, 104, 154, 104, 161, 103 + 99 * boost)
    }
    c.restore()
  }
  polygon(c, '#191820', -288, -129, 288, -129, 266, -93, -266, -93)
  polygon(c, '#4e4951', -288, -129, 288, -129, 270, -116, -270, -116)
  polygon(c, '#090c12', -288, -138, -267, -138, -259, -82, -291, -82)
  polygon(c, '#090c12', 288, -138, 267, -138, 259, -82, 291, -82)
  c.fillStyle = rallyInk
  c.fillRect(-61, 10, 122, 49)
  type(c, year, 0, 49, 106, 38, 'StoryCondensed', night)
}

export const rally: Art = (c, story) => {
  const sky = c.createLinearGradient(0, 0, 0, 1150)
  sky.addColorStop(0, '#090b0e')
  sky.addColorStop(0.61, '#1c1b24')
  sky.addColorStop(0.81, '#802328')
  sky.addColorStop(1, '#ff7332')
  const buildings = Array.from(
    { length: 45 },
    (_, i) => story.days[Math.floor((i * story.days.length) / 45)]!,
  )
  const weeks = Array.from({ length: Math.ceil(story.days.length / 7) }, (_, i) =>
    story.days.slice(i * 7, i * 7 + 7),
  )
  const highlights = story.highlights.flatMap((group) => group.cells)
  return ({ t, since, scene, pulse }) => {
    c.fillStyle = sky
    c.fillRect(0, 0, 1080, 1920)
    const corner = sin(t * 1.73) * 0.65 + 0.3 * sin(t * 2.65)
    const line = scene === 4 ? arrive(since, 0, 1) : 0
    const turbo = ease(t, 8.89, 9.73) - ease(t, 11.6, 12.82)
    const bend = corner * (1 - line)
    const vanishing = 540 + 212 * bend
    const horizon = 1150
    halo(c, vanishing, 1070, 393, '#ff542bcc')
    disc(c, vanishing, 1088, 193, '#ffe6a2')
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#ff752f'
      c.fillRect(vanishing - 209, 1075 + 27 * i, 420, 4 + 4 * i)
    }
    for (let i = 0; i < 2; i++) {
      c.beginPath()
      c.moveTo(0, 1178)
      for (let j = 0; j <= 24; j++) {
        const x = (j - 2) * 60 - 26 * bend
        const y = 1141 - (0.41 + 0.33 * noise(j * 7 + i)) * Math.abs(x - vanishing) * 0.41 + 48 * i
        c.lineTo(x, y)
      }
      c.lineTo(1080, 1195)
      c.fillStyle = i ? '#151822' : '#51202b'
      c.fill()
    }
    for (const [i, day] of buildings.entries()) {
      const x = i * 28 - 32 - 54 * bend
      const h = 24 + day.level * 28 + 28 * noise(i + 31)
      c.fillStyle = '#10121c'
      c.fillRect(x, 1168 - h, 27, h)
      c.fillStyle = i % 3 ? '#ff604e' : '#fff2c6'
      c.fillRect(x + 3, 1172 - h, 18, 5)
    }
    c.fillStyle = '#2b2c34'
    c.fillRect(0, horizon, 1080, 780)
    function road(z: number, lane: number) {
      const curve = bend * 212 * (1 - z) ** 2
      return [540 + curve + (54 + z * 713) * lane, horizon + 810 * z]
    }
    function patch(a: number, b: number, l: number, r: number, fill: string) {
      polygon(c, fill, ...road(a, l), ...road(a, r), ...road(b, r), ...road(b, l))
    }
    const speed = t * 5.2 + 1.6 * ease(t, 8.89, 10.3)
    for (let i = -1; i < 27; i++) {
      const d = Math.max(0, (i + fract(speed)) / 26)
      const z = d * d,
        z2 = ((i + 1 + fract(speed)) / 26) ** 2
      const stripe = (i - Math.floor(speed)) % 2 === 0
      patch(z, z2 + 0.002, -1, 1, stripe ? '#22242d' : '#252731')
      for (const side of [-1, 1]) {
        patch(z, z2 + 0.002, side * 1.03, side * 1.18, stripe ? red : rallyInk)
        patch(z, z2 + 0.002, side * 0.94, side * 0.956, rallyInk)
        if (stripe) patch(z, z2 + 0.002, side * 0.41, side * 0.431, silver)
      }
    }
    for (let i = 0; i < 98; i++) {
      const z = fract(t * (0.46 + noise(i) * 0.42) + noise(230 + i)) ** 2
      const lane = (i % 2 ? -1 : 1) * (0.71 + noise(i + 13) * 1.42)
      patch(z, z + 0.067 + turbo * 0.11, lane, lane + 0.008, i % 4 ? '#fffcea4d' : '#ff7557ae')
    }
    if (line > 0) {
      const end = 1152 - 291 * line
      c.fillStyle = night
      c.fillRect(151, end, 778, 108)
      c.fillRect(165, end, 25, 437)
      c.fillRect(890, end, 25, 437)
      for (let k = 0; k < 2; k++)
        for (let j = 0; j < 18; j++) {
          c.fillStyle = (j + k) % 2 === 0 ? night : rallyInk
          c.fillRect(162 + j * 42, end + 12 + k * 42, 42, 42)
        }
      const distance = ease(since, 0.54, 1.89)
      const count = 20
      for (let i = 0; i < count; i++)
        for (let j = 0; j < 3; j++) {
          const d = distance * (1 + j * 0.05)
          patch(
            d,
            d + 0.05 * distance,
            -1 + i * 0.1,
            -0.9 + i * 0.1,
            (j + i) % 2 === 0 ? night : rallyInk,
          )
        }
    }
    c.save()
    const carScale = 1 + 0.02 * pulse - 0.25 * ease(t, 1.73, 3.27) + 0.16 * turbo + 0.31 * line
    c.translate(540 - 104 * bend, 1468 + 42 * sin(t * 1.3) + 18 * pulse)
    c.rotate(-0.062 * bend)
    c.scale(carScale, carScale)
    racer(c, story.year, Math.abs(bend), turbo * (0.65 + 0.35 * cos(t * 27)))
    c.restore()
    const rev = scene === 0 ? 0.72 + 0.06 * sin(t * 1.9) + 0.06 * pulse : arrive(since, 0, 1.58)
    const pitch = 834 / Math.max(12, weeks.length)
    for (const [i, week] of weeks.entries()) {
      const x = 530 + pitch * (i - weeks.length / 2)
      const h = 24 + week.reduce((sum, day) => sum + day.level * 1.6, 0)
      const lit = week.some((day) =>
        scene === 3
          ? story.run.includes(day)
          : scene === 2
            ? highlights.includes(day)
            : day.count > 0,
      )
      const color =
        !lit || i / weeks.length > rev
          ? '#605a62'
          : scene === 3 || i / weeks.length > 0.71
            ? red
            : rallyInk
      const end = x + pitch * 0.69
      polygon(c, color, x, 1762, end, 1762, end + h * 0.32, 1762 - h, x + h * 0.32, 1762 - h)
    }
    for (let i = 0; i < 3; i++) {
      polygon(
        c,
        i === 2 ? red : '#ffffff31',
        852 + 67 * i,
        0,
        902 + 67 * i,
        0,
        834 + 67 * i,
        160,
        784 + 67 * i,
        160,
      )
    }
  }
}
