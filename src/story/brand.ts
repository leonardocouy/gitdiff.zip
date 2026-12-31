import { palette } from './theme'
import { arrive, ease } from './timeline'
import type { Story } from './compose'
import type { Pen } from './templates/stage'

const { ink, pine, leaf, mint, paper } = palette
const marks = { ink: new Image(), dark: new Image() }

async function loadMark(image: HTMLImageElement, src: string) {
  if (image.complete && !image.naturalWidth) image.src = src
  await image.decode()
}

export function loadMarks() {
  return Promise.all([
    loadMark(marks.ink, '/logos/gitdiff-ink.svg'),
    loadMark(marks.dark, '/logos/gitdiff-on-dark.svg'),
  ])
}

export function wordmark(c: Pen, x: number, y: number, width: number, lightBackground = false) {
  c.drawImage(lightBackground ? marks.ink : marks.dark, x, y, width, (width * 137) / 784)
}

export const formats = { story: [1080, 1920], feed: [1080, 1350], wide: [1200, 630] } as const
export type Format = keyof typeof formats
export type Card = 'cover' | 'activity' | 'closing'

// Adapted from the kit's decorative ridge. Local calendar counts replace the handle seed.
function ridge(c: Pen, story: Story, format: Format, cover: boolean, time: number) {
  const wide = format === 'wide'
  const [width, height] = formats[format]
  const columns = wide ? 60 : 45,
    unit = width / columns
  let seed = 21
  for (const day of story.days) seed = (Math.imul(seed, 31) + day.count) >>> 0
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const peak = wide ? 45 + Math.floor(random() * 7) : 22 + Math.floor(random() * 9)
  const max = wide ? 19 : format === 'story' ? 32 : 21
  const layers: [number, number][][] = wide
    ? [
        [
          [36, 5],
          [peak, max],
          [58, 11],
        ],
        [
          [39, 4],
          [peak + 5, 13],
          [62, 6],
        ],
        [
          [36, 1],
          [50, 5],
          [58, 8],
        ],
      ]
    : [
        [
          [6, max * 0.52],
          [peak, max],
          [42, max * 0.57],
        ],
        [
          [0, max * 0.41],
          [peak - 4, max * 0.72],
          [38, max * 0.5],
        ],
        [
          [7, max * 0.27],
          [peak + 5, max * 0.42],
          [44, max * 0.33],
        ],
      ]
  const colors = cover ? [leaf, pine, ink] : [pine, leaf, mint]
  for (let x = 0; x < columns; x++) {
    const heights = layers.map((range, i) =>
      Math.round(
        Math.max(...range.map(([p, h]) => h - Math.abs(x - p) * (wide ? 0.93 : 1.03 - i * 0.19))) +
          random() * 0.8,
      ),
    )
    if (wide && x < 29) continue
    for (let row = 0; row < max + 2; row++) {
      const index = heights.findLastIndex((h) => row < h)
      if (index < 0) continue
      let color = colors[index]!
      if (index === 0 && x <= peak && row >= heights[0]! - 2 && x > peak - 10)
        color = cover ? ink : mint
      if (index === 0 && x > peak && row === heights[0]! - 2) continue
      if (index > 0 && row === heights[index]! - 1 && random() > 0.7) color = colors[index - 1]!
      const delay = (row / max) * 1.15 + Math.abs(x - peak) * 0.021
      const size = (unit - 2) * arrive(time, delay, delay + 0.38)
      if (!size) continue
      const pad = (unit - size) / 2
      c.fillStyle = color
      c.fillRect(x * unit + pad, height - (row + 1) * unit + pad, size, size)
    }
  }
}

function signature(c: Pen, wide: boolean, tall: boolean, time: number) {
  const u = wide ? 12 : 23,
    x = wide ? 746 : 68,
    y = wide ? 225 : tall ? 1150 : 803
  const left = x - (1 - arrive(time, 0, 0.48)) * 350
  const right = x + (1 - arrive(time, 0.08, 0.56)) * 350
  c.fillStyle = pine
  c.fillRect(left, y, 24 * u, 9 * u)
  c.fillStyle = paper
  c.fillRect(left + 8.5 * u, y + 3.5 * u, 7 * u, 2 * u)
  c.fillStyle = mint
  c.fillRect(right + 8 * u, y + 11 * u, 24 * u, 9 * u)
  c.fillStyle = ink
  c.fillRect(right + 17 * u, y + 14.5 * u, 6 * u, 2 * u)
  c.fillRect(right + 19 * u, y + 12.5 * u, 2 * u, 6 * u)
}

export function brandCard(
  c: Pen,
  story: Story,
  type: Card,
  format: Format,
  time = Infinity,
  hook?: string,
) {
  const { year, dateRange, summary } = story
  const [w, h] = formats[format]
  const wide = format === 'wide',
    tall = format === 'story'
  const cover = type === 'cover',
    end = type === 'closing'
  const pad = wide ? 64 : 68,
    top = wide ? 54 : tall ? 222 : 68
  const fg = cover || end ? ink : paper
  function line(
    text: string,
    x: number,
    y: number,
    max: number,
    size: number,
    color: string,
    mono = false,
    right = false,
  ) {
    const set = (px: number) => {
      c.font = mono ? '500 ' + px + 'px "IBM Plex Mono"' : '900 ' + px + 'px "Inter Tight"'
      c.letterSpacing = (mono ? 0 : -0.026 * px) + 'px'
    }
    set(size)
    const length = c.measureText(text).width
    if (length > max) set((size * max) / length)
    c.textAlign = right ? 'right' : 'left'
    c.fillStyle = color
    c.fillText(text, x, y, max)
  }
  c.save()
  c.fillStyle = cover ? mint : end ? paper : ink
  c.fillRect(0, 0, w, h)
  wordmark(c, pad, top, wide ? 231 : 325, cover || end)
  line(
    cover ? 'YEAR IN CODE' : year + '  /  ' + (end ? 'END OF DIFF' : 'ACTIVITY'),
    w - pad,
    top + (wide ? 31 : 42),
    wide ? 430 : 550,
    wide ? 22 : 29,
    fg,
    true,
    true,
  )
  if (!end) ridge(c, story, format, cover, time)
  if (cover) {
    const lift = 40 * (1 - arrive(time, 0, 0.56))
    line(
      year,
      pad - (wide ? 6 : 9),
      (wide ? 345 : tall ? 767 : 518) + lift,
      wide ? 680 : w - pad * 2 + 18,
      wide ? 310 : 435,
      ink,
    )
    line(
      'You made a diff.',
      pad,
      wide ? 440 : tall ? 913 : 656,
      wide ? 590 : w - pad * 2,
      wide ? 81 : 131,
      ink,
    )
    c.globalAlpha *= ease(time, 0.58, 1)
    line(
      hook ?? dateRange,
      pad,
      wide ? 548 : tall ? 1032 : 728,
      wide ? 500 : w - pad * 2,
      wide ? 27 : hook ? 44 : 36,
      ink,
      true,
    )
  } else if (!end) {
    line(
      summary.active.toLocaleString('en-US'),
      pad - 6,
      wide ? 320 : tall ? 741 : 481,
      wide ? 670 : w - pad * 2 + 10,
      wide ? 273 : 414,
      paper,
    )
    line(
      summary.active === 1 ? 'active day' : 'active days',
      pad,
      wide ? 445 : tall ? 934 : 672,
      wide ? 539 : w - pad * 2,
      wide ? 60 : 93,
      mint,
      true,
    )
    line(
      dateRange,
      pad,
      wide ? 550 : tall ? 1032 : 749,
      wide ? 500 : w - pad * 2,
      wide ? 27 : 36,
      paper,
      true,
    )
  } else {
    signature(c, wide, tall, time)
    const y = wide ? 295 : tall ? 626 : 397
    line('See you', pad - 4, y, wide ? 655 : w - pad * 2, wide ? 132 : 201, ink)
    line(
      'next push.',
      pad - 4,
      y + (wide ? 134 : 201),
      wide ? 635 : w - pad * 2,
      wide ? 132 : 201,
      ink,
    )
    line(
      summary.total.toLocaleString('en-US') +
        (summary.total === 1 ? ' contribution' : ' contributions') +
        '  /  ' +
        dateRange,
      pad,
      wide ? 554 : tall ? 992 : 719,
      wide ? 648 : w - pad * 2,
      wide ? 25 : 36,
      ink,
      true,
    )
  }
  c.restore()
}
