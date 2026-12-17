import { arrive, ease } from '../timeline'
import { fract, halo, layer, noise, stroke, tau, type Art, type Pen } from './stage'

export const arcadeInk = '#fff5fb',
  arcadeAccent = '#72fffa'
const purple = '#160b31'
const yellow = '#fff18a'
const trophy = [
  '    111111111111111    ',
  '   16555555555554431   ',
  '   14444444444443321   ',
  ' 111165555555554431111 ',
  '16441665555555444314431',
  '15111665559555444311131',
  '141 165559995544431 131',
  '141 165599999544431 131',
  '131 165555955544431 131',
  ' 131165555955544431131 ',
  '  1216655595554443121  ',
  '   11165555554443111   ',
  '      16655544431      ',
  '       114443311       ',
  '         15331         ',
  '         15331         ',
  '        1654431        ',
  '      11111111111      ',
  '     1888888888871     ',
  '     1874545444771     ',
  '    188888888877771    ',
  '    111111111111111    ',
]
const gem = [
  '     1111111     ',
  '    165555541    ',
  '   16554444431   ',
  '  1654444444331  ',
  ' 165966666665531 ',
  ' 164445696544431 ',
  '  1344569654431  ',
  '   13456965431   ',
  '    134696431    ',
  '     1346431     ',
  '      13331      ',
  '       131       ',
  '        1        ',
]
const bolt = [
  '       1111111 ',
  '      16555431 ',
  '     16555431  ',
  '    16555431   ',
  '   16555431    ',
  '  1655543111111',
  ' 16555555554431',
  ' 1111155554431 ',
  '     15554431  ',
  '    1554431    ',
  '   154431      ',
  '  14431        ',
  '  1431         ',
  ' 131           ',
  ' 11            ',
]
const gold = [
  '',
  purple,
  '#b43d66',
  '#e67333',
  '#ffad34',
  '#ffdf4d',
  '#ffffc8',
  '#57349b',
  '#9562f2',
  '#f47d2e',
]
const aqua = ['', purple, '#372a88', '#3b67ee', '#35a5fa', '#57f9ff', '#e1feff', '', '', '#51dcf6']
const pink = ['', purple, '#77129c', '#9433bb', '#db4ac6', '#ff8bb0', '#ffdeeb', '', '', '#ffffff']
function sprite(c: Pen, rows: string[], x: number, y: number, s: number, palette: string[]) {
  if (s < 1) return
  const unit = Math.round(s)
  const left = Math.round(x - (rows[0]!.length * unit) / 2),
    top = Math.round(y - (rows.length * unit) / 2)
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]!
    for (let i = 0; i < row.length; i++) {
      if (row[i] === ' ') continue
      c.fillStyle = palette[Number(row[i])]!
      c.fillRect(left + i * unit, top + j * unit, unit, unit)
    }
  }
}
function flare(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.fillRect(x - r * 2.5, y - r / 2, 5 * r, r)
  c.fillRect(x - r / 2, y - r * 2.5, r, 5 * r)
  c.fillRect(x - r * 1.5, y - r * 1.5, 3 * r, 3 * r)
}
export const arcade: Art = (c, story) => {
  const sky = c.createLinearGradient(0, 50, 0, 1900)
  sky.addColorStop(0, '#120924')
  sky.addColorStop(0.41, '#291061')
  sky.addColorStop(0.66, '#943dcf')
  sky.addColorStop(0.75, '#f35c99')
  sky.addColorStop(1, '#130621')
  const sun = c.createLinearGradient(0, 842, 0, 1430)
  sun.addColorStop(0, '#ffee85')
  sun.addColorStop(0.35, '#ff905c')
  sun.addColorStop(1, '#fd3d9f')
  const city = Array.from({ length: 44 }, (_, i) => story.days[i % story.days.length]!)
  const tiles = ['#342065', '#466bf6', '#0de4e8', '#aaffc7', '#feee79']
  const rows = Math.ceil(story.days.length / 21)
  return ({ t, beat, scene, since, enter, exit, pulse }) => {
    c.fillStyle = sky
    c.fillRect(0, 0, 1080, 1920)
    const tick = Math.floor(t * 12)
    for (let i = 0; i < 110; i++) {
      const x = noise(i) * 1080,
        y = noise(i + 900) * 1364
      c.globalAlpha = y < 820 ? 0.38 : 0.8
      if (i % 5 === 0)
        flare(c, x, y, 4 + Math.round(Math.sin(beat + i) * 2), i % 2 ? arcadeAccent : yellow)
      else {
        c.fillStyle = '#ffe5ed'
        c.fillRect(x, y, 4, 4)
      }
    }
    c.globalAlpha = 1
    halo(c, 540, 1176, 565, '#ffa14ccc')
    c.save()
    c.beginPath()
    c.arc(540, 1200, 349, 0, tau)
    c.clip()
    c.fillStyle = sun
    c.fillRect(164, 837, 750, 214)
    for (let i = 0; i < 10; i++) c.fillRect(164, 1050 + i * 48, 750, 43 - 4 * i)
    c.restore()

    for (const [i, day] of city.entries()) {
      const x = ((i * 61 - 12 * t + 2640) % 1334) - 108
      const h = 44 + Math.abs(x - 540) * 0.42 + day.level * 31 + Math.round(3 * Math.sin(i + t)) * 8
      c.fillStyle = i > 21 ? '#19103c' : '#502791'
      c.fillRect(x, 1453 - h, 59, Math.ceil(h))
      c.fillRect(x + 7, 1446 - h, 35, 22)
      c.fillStyle = i % 4 === 0 ? '#ffd68a' : '#9d60e1'
      for (let j = 0; j < h / 28; j++)
        if (noise(i * 10 + j) > 0.26) c.fillRect(x + 11 + (j % 2) * 19, 1473 - h + j * 24, 9, 8)
    }
    c.fillStyle = purple
    c.fillRect(0, 1450, 1080, 500)
    c.beginPath()
    for (let i = -11; i <= 11; i++) {
      c.moveTo(540 + i * 57, 1450)
      c.lineTo(540 + i * 283, 1930)
    }
    for (let i = 0; i < 11; i++) {
      const y = 1450 + 490 * fract((i + t * 3.5) / 11) ** 2
      c.moveTo(0, y)
      c.lineTo(1080, y)
    }
    stroke(c, '#8841cc', 4)
    c.fillStyle = '#f896ff'
    c.fillRect(0, 1448, 1080, 7)
    c.fillStyle = '#c471ff3a'
    c.beginPath()
    c.ellipse(540, 1559, 284, 32, 0, 0, tau)
    c.fill()
    const bob = Math.round(3 * Math.sin(t * 3)) * 8
    layer(c, 1 - exit, () => {
      if (scene === 1) {
        const unit = 36
        for (const day of story.days) {
          const i = day.index
          const reveal = arrive(
            since,
            (i * 1.5) / story.days.length,
            0.24 + (i * 1.5) / story.days.length,
          )
          const y = 1222 + (Math.floor(i / 21) - (rows - 1) / 2) * unit
          const x = 540 + ((i % 21) - (Math.min(21, story.days.length) - 1) / 2) * unit
          const w = unit * reveal
          c.fillStyle = purple
          c.fillRect(x - w / 2 - 2, y - w / 2 - 2, w + 4, w + 4)
          c.fillStyle = reveal < 0.98 ? '#fff' : tiles[day.level]!
          c.fillRect(x - w / 2 + 2, y - w / 2 + 2, w - 4, w - 4)
          if (reveal > 0.7) {
            c.fillStyle = '#ffffff6f'
            c.fillRect(x - w / 2 + 3, y - w / 2 + 3, w - 6, 4)
          }
        }
      } else if (scene === 2) {
        const count = story.highlights.length
        for (const [i, h] of story.highlights.entries()) {
          const x = 540 + (i - (count - 1) / 2) * 458
          const rise = arrive(since, i * 0.38, 0.47 + i * 0.38)
          const y = 1205 + bob * (i ? 1 : -1) + 100 * (1 - rise)
          sprite(c, gem, x, y, 24 * rise, i ? pink : aqua)
          const n = h.cells.length
          for (let j = 0; j < n; j++) {
            const angle = t * (i ? 1 : -1) + (tau * j) / n
            c.fillStyle = i ? '#ffb3ef' : arcadeAccent
            c.fillRect(x + 214 * Math.cos(angle) - 6, 1450 + 74 * Math.sin(angle) - 6, 13, 13)
          }
        }
      } else if (scene === 3) {
        const climb = ease(since, 0, 1.53)
        const steps = Math.min(8, story.run.length)
        for (let j = 0; j < steps; j++) {
          const x = 540 + (j - (steps - 1) / 2) * 109
          const y = 1490 - j * 47
          c.fillStyle = purple
          c.fillRect(x - 53, y, 108, 65)
          c.fillStyle = j < climb * steps ? arcadeAccent : '#9747ce'
          c.fillRect(x - 46, y + 6, 94, 43)
          c.fillStyle = '#fff9b4'
          c.fillRect(x - 45, y + 7, 92, 8)
        }
        const distance = climb * (steps - 1)
        sprite(
          c,
          bolt,
          540 + (distance - (steps - 1) / 2) * 109,
          1344 - distance * 47 - 64 * Math.sin(fract(distance) * Math.PI) + bob,
          16 * enter,
          gold,
        )
      } else if (scene === 4) {
        const rise = arrive(since, 0, 0.66)
        halo(c, 540, 1247, 465, '#fff191')
        for (let i = 0; i < 90; i++) {
          const f = fract(beat * 0.12 + noise(i))
          const dx = (noise(i + 130) - 0.5) * 1040
          const x = 540 + dx * (0.52 + f)
          const y = 1300 + 780 * f * f - f * (1150 + noise(i + 37) * 412)
          if (y < 854) continue
          c.fillStyle = [arcadeAccent, yellow, '#ff76b3', '#faf5ff'][i % 4]!
          c.fillRect(x, y, 12, 12 + 9 * (i % 2))
        }
        sprite(c, trophy, 540, 1240 + bob + (1 - rise) * 455, 27 * rise + 1.2 * pulse, gold)
      } else {
        const power = arrive(t, 0.27, 0.88)
        const side = 90 * (1 - power)
        c.fillStyle = yellow
        c.fillRect(540 - side / 2, 1198 + bob - side / 2, side, side)
        sprite(c, bolt, 526, 1198 + bob, (34 + pulse * 2) * power, gold)
      }
      if (scene !== 1) {
        for (let i = 0; i < 18; i++) {
          const x = i % 2 ? 825 + noise(i) * 186 : 60 + noise(i) * 190
          const y = 891 + noise(i + 16) * 684
          flare(c, x, y, 6 + Math.round(5 * Math.sin(tick / 2 + i)), i % 2 ? yellow : arcadeAccent)
        }
      }
    })
  }
}
