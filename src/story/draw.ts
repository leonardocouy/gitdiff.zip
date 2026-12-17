import { countLabel, type Story } from './compose'
import { arrange } from './layout'
import { levels, shadows, sides, theme } from './theme'
import { arrive, clamp, duration, ease, fps, height, mix, progress, width } from './timeline'

const { ink, gray, bright, mint, background } = theme

export function createRenderer(canvas: HTMLCanvasElement, story: Story) {
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('This browser cannot draw the video.')
  const c = context
  const { days, run, summary, highlights, selected } = story
  const { groups, runPoints, skyline, halfWidth } = arrange(story)
  const branch = new Path2D(import.meta.env.BRANCH_PATH)
  const pointer = new Path2D('M0 0 L0 112 L28 84 L48 130 L72 119 L51 75 L91 75 Z')
  const glow = c.createRadialGradient(540, 1130, 40, 540, 1130, 940)
  glow.addColorStop(0, '#113326')
  glow.addColorStop(1, background)
  function layer(opacity: number, draw: () => void) {
    if (opacity <= 0) return
    c.save()
    c.globalAlpha *= clamp(opacity)
    draw()
    c.restore()
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
    stroke = false,
  ) {
    c.beginPath()
    c.roundRect(x - w / 2, y - h / 2, w, h, r)
    if (stroke) {
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function type(
    text: string,
    x: number,
    y: number,
    size: number,
    weight = 700,
    color = ink,
    align: CanvasTextAlign = 'center',
    mono = false,
  ) {
    c.font = mono ? size + 'px StoryMono' : weight + ' ' + size + 'px StoryInter'
    c.letterSpacing = mono ? '0px' : -size * 0.052 + 'px'
    c.textAlign = align
    c.fillStyle = color
    if (align === 'center' && c.measureText(text).width > 864) {
      const fitted = Math.floor((size * 864) / c.measureText(text).width)
      c.font = weight + ' ' + fitted + 'px StoryInter'
      c.letterSpacing = -fitted * 0.052 + 'px'
    }
    c.fillText(text, x, y)
  }
  function tile(x: number, y: number, size: number, color: string) {
    if (size > 0.1) rect(x, y, size, size, size * 0.17, color)
  }

  function backdrop(time: number) {
    c.fillStyle = background
    c.fillRect(0, 0, width, height)
    layer(0.75, () => {
      c.fillStyle = glow
      c.fillRect(0, 0, width, height)
    })
    for (let y = 420; y < height; y += 42) {
      c.fillStyle = 'rgba(120,166,153,' + 0.21 * clamp((y - 400) / 900) + ')'
      for (let x = 14; x < width; x += 42) c.fillRect(x, y, 3, 3)
    }
    c.save()
    c.translate(110, 227)
    c.scale(3.1, 3.1)
    c.fillStyle = bright
    c.fill(branch)
    c.restore()
    type('GitHub', 174, 266, 46, 700, ink, 'left')
    type('/  ' + story.year, 346, 264, 36, 500, gray, 'left', true)
    type(story.dateRange, 970, 264, 32, 500, gray, 'right', true)
    rect(540, 316, 860, 2, 1, theme.border)
    rect(110 + (430 * time) / duration, 316, (860 * time) / duration, 3, 1, '#3fb950')
  }

  function intro(t: number) {
    const close = ease(t, 2.22, 2.69)
    layer(1 - close, () => {
      c.translate(0, -65 * close)
      type('One green square.', 540, 539, 96, 770)
      const words = ['One day I worked', 'on software.']
      words.forEach((word, i) => {
        const shown = arrive(t, 0.51 + i * 0.17, 1.03 + i * 0.17)
        layer(shown, () => type(word, 540, 660 + i * 114 + (1 - shown) * 32, 95, 740, bright))
      })
    })
    const zoom = ease(t, 2.18, 2.99)
    const step = mix(182, 36, zoom),
      size = step * 0.81
    const tap = ease(t, 0.42, 0.52) - ease(t, 0.52, 0.7)
    layer(1 - ease(t, 2.43, 2.96), () => {
      c.translate(540, 1195 - 200 * zoom)
      for (let row = -1; row <= 3; row++) {
        for (let col = -3; col <= 3; col++) {
          const distance = Math.hypot(col, row)
          if (!distance) continue
          const wave = ease(t, 0.51 + distance * 0.105, 0.87 + distance * 0.105)
          const day = days[selected.index + col * 7 + row]
          layer(Math.pow(clamp(1 - distance / 3.35), 1.4), () => {
            tile(col * step, row * step, size, background)
            tile(col * step, row * step, size, '#212a32')
            layer(wave, () => tile(col * step, row * step, size, levels[day?.level ?? 0]!))
          })
        }
      }
      const unit = size * (1 - 0.095 * tap)
      c.save()
      c.shadowColor = '#28df5c77'
      c.shadowBlur = 66
      tile(0, 0, unit, bright)
      c.restore()
      c.lineWidth = 4
      rect(0, 0, unit + 21, unit + 21, unit * 0.22, mint, true)
      const cursor = arrive(t, 0, 0.5)
      const out = ease(t, 1.55, 2.2)
      layer(1 - out, () => {
        c.translate(35 + 245 * (1 - cursor) + 70 * out, 36 + 172 * (1 - cursor) + 110 * out)
        c.scale(1 - 0.15 * tap, 1 - 0.15 * tap)
        c.rotate(-0.23)
        c.lineJoin = 'round'
        c.lineWidth = 10
        c.strokeStyle = background
        c.stroke(pointer)
        c.fillStyle = ink
        c.fill(pointer)
      })
    })
  }

  function calendar(t: number) {
    const fill = progress(t, 2.64, 4.48)
    const picked = Math.min(days.length, 2 + Math.floor(fill * (days.length - 2)))
    const active = days.slice(0, picked).filter((day) => day.count).length
    const exit = ease(t, 5.72, 6.08)
    layer(arrive(t, 2.57, 2.96) * (1 - exit), () => {
      c.translate(0, -exit * 90)
      type(countLabel(active, 'day'), 540, 560, 182, 790)
      type('out of ' + days.length + ' ' + story.period + '.', 540, 680, 75, 580, gray)
    })
    const enter = arrive(t, 2.49, 3.04)
    layer(enter, () => {
      for (const day of days) {
        const delay = (day.index / days.length) * 1.84
        const reveal = arrive(t, 2.6 + delay, 2.77 + delay)
        const group = groups.get(day.index)
        const fold = ease(t, 5.85 + day.band * 0.04, 6.52 + day.band * 0.04)
        let x = mix(540, day.x, enter)
        let y = mix(995, day.y, enter)
        let size = day.size * enter
        if (group) {
          const { position, order } = group
          x = mix(x, position.x, fold)
          y = mix(y, position.y, fold)
          size = mix(size, position.size, fold)
          const shift = ease(t, 8.75 + day.weekday * 0.019, 9.4 + day.weekday * 0.019)
          const point = runPoints[order]
          if (point) {
            x = mix(x, point.x, shift)
            y = mix(y, point.y, shift)
            size = mix(size, point.size, shift)
          } else size *= 1 - shift
        } else size *= 1 - ease(t, 5.79 + day.weekday * 0.02, 6.18 + day.weekday * 0.02)
        if (size < 0.1) continue
        const flash = Math.sin(reveal * Math.PI)
        const color = flash > 0.58 ? mint : levels[day.level]!
        tile(x, y, size * (1 + 0.19 * flash), reveal > 0 ? color : levels[0]!)
        if (group && fold > 0) layer(fold, () => tile(x, y, size, group.first ? bright : '#37b859'))
      }
    })
    layer(1 - ease(t, 8.68, 8.96), () => {
      for (const [i, group] of highlights.entries()) {
        const appear = arrive(t, 6.08 + i * 0.82, 6.56 + i * 0.82)
        const baseline = highlights.length === 1 ? 858 : 704 + i * 426
        layer(appear, () => type(group.title, 540, baseline + 46 * (1 - appear), 122, 740))
      }
      layer(arrive(t, 6.04, 6.44), () => type(story.highlightLabel, 540, 506, 61, 540, gray))
    })
  }

  function streak(t: number) {
    const leave = ease(t, 11.35, 11.85)
    layer(arrive(t, 8.88, 9.43) * (1 - leave), () => {
      c.translate(0, -90 * leave)
      if (story.focus === 'streak') {
        type(countLabel(run.length, 'day'), 540, 558, 191, 800, bright)
        type('in a row.', 540, 691, 121, 730)
      } else if (story.focus === 'busiest') {
        type('My busiest day', 540, 558, 111, 780)
        type(countLabel(run[0]!.count, 'contribution'), 540, 689, 90, 730, bright)
      } else {
        type('Every streak', 540, 558, 125, 800)
        type('starts with one.', 540, 691, 110, 730, bright)
      }
      layer(arrive(t, 9.22, 9.54), () =>
        type(story.runRange, 540, 792, 41, 500, gray, 'center', true),
      )
    })
    if (t < 9.38 || t >= 11.59) return
    runPoints.forEach(({ x, y, size }, i) => {
      const delay = i * (0.871 / run.length)
      const sweep = progress(t, 9.38 + delay, 9.69 + delay)
      const start = i < groups.size ? 1 : arrive(t, 9.38 + delay, 9.59 + delay)
      const settled = i < highlights[0]!.cells.length ? bright : '#37b859'
      const color = sweep < 0.77 ? mint : bright
      tile(
        x,
        y,
        size * start * (1 + Math.sin(sweep * Math.PI) * 0.18),
        sweep > 0.05 ? color : settled,
      )
    })
    layer(arrive(t, 10.25, 10.57), () => {
      const end = runPoints.at(-1)!
      c.lineWidth = 3
      rect(end.x, end.y, end.size * 1.16, end.size * 1.16, end.size * 0.23, ink, true)
      if (story.focus === 'streak') {
        const caption = story.ongoing ? 'Still going.' : 'My longest streak.'
        layer(1 - ease(t, 11.31, 11.56), () => type(caption, 540, 1443, 63, 630))
      }
    })
  }

  function polygon(points: number[][], color: string) {
    c.fillStyle = color
    c.beginPath()
    for (const point of points) c.lineTo(point[0]!, point[1]!)
    c.closePath()
    c.fill()
  }
  function finale(t: number) {
    const morph = ease(t, 11.58, 12.34)
    const turn = arrive(t, 11.57, 12.88)
    const build = progress(t, 11.69, 12.93)
    const number = Math.round(summary.total * (1 - (1 - build) ** 2))
    layer(arrive(t, 11.67, 12.24), () => {
      const digits = number.toLocaleString('en-US')
      if (digits.length > 12) {
        const middle = digits.lastIndexOf(',', digits.length / 2 + 2) + 1
        type(digits.slice(0, middle), 540, 492, 175, 810)
        type(digits.slice(middle), 540, 641, 175, 810)
      } else type(digits, 540, 607, 264, 810)
      type(
        summary.total === 1 ? 'GitHub contribution.' : 'GitHub contributions.',
        540,
        730,
        76,
        590,
        gray,
      )
      const pride = arrive(t, 12.93, 13.43)
      layer(pride, () =>
        type(
          story.focus === 'first' ? 'Just getting started.' : 'What a year.',
          540,
          880 + (1 - pride) * 36,
          100,
          760,
          bright,
        ),
      )
    })
    for (const bar of skyline) {
      const { day, from } = bar
      const x = mix(from?.x ?? 540, bar.x, turn)
      const y = mix(from?.y ?? 1130, bar.y, turn)
      const delay = (day.index / days.length) * 1.25
      const grow = arrive(t, 11.93 + delay, 12.78 + delay)
      const h = bar.rise * grow
      const w = halfWidth * (from ? 1 : morph),
        v = w * 0.5
      if (from && morph < 1) layer(1 - morph, () => tile(x, y, from.size * (1 - morph), bright))
      if (!w) continue
      layer(morph, () => {
        polygon(
          [
            [x - w, y - h],
            [x, y + v - h],
            [x, y + v],
            [x - w, y],
          ],
          shadows[day.level]!,
        )
        polygon(
          [
            [x + w, y - h],
            [x, y + v - h],
            [x, y + v],
            [x + w, y],
          ],
          sides[day.level]!,
        )
        const flash = grow > 0.18 && grow < 0.8 && day.count > 0
        polygon(
          [
            [x - w, y - h],
            [x, y - v - h],
            [x + w, y - h],
            [x, y + v - h],
          ],
          flash ? mint : levels[day.level]!,
        )
      })
    }
  }
  return function drawFrame(frame: number) {
    const t = frame / fps
    backdrop(t)
    if (t < 3) intro(t)
    if (t >= 2.49 && t < 9.49) calendar(t)
    if (t >= 8.88 && t < 11.85) streak(t)
    if (t >= 11.58) finale(t)
  }
}
