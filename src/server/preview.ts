import { Resvg } from '@cf-wasm/resvg/workerd'
import heavy from '../assets/fonts/intertight-heavy.ttf?inline'
import mono from '../assets/fonts/ibmplexmono.woff2?inline'
import { countLabel } from '../story/compose'
import { levels, palette } from '../story/theme'
import { replay, type Publication } from '../story/publication'

const fonts = [heavy, mono].map((font) => Buffer.from(font.split(',')[1]!, 'base64'))

export async function preview(cut: Publication) {
  const {
    title,
    story: { days, year, summary },
  } = replay(cut)
  const { ink, paper, mint } = palette
  const step = 20
  const grid = days
    .map(
      ({ week, weekday, level }) =>
        '<rect x="' +
        (64 + week * step) +
        '" y="' +
        (416 + weekday * step) +
        '" width="16" height="16" rx="3" fill="' +
        levels[level] +
        '"/>',
    )
    .join('')
  const stats =
    countLabel(summary.total, 'contribution') + '  /  ' + countLabel(summary.active, 'active day')
  const size = Math.min(124, Math.floor(1600 / title.length))
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">',
    '<rect width="1200" height="630" fill="' + ink + '"/>',
    '<g transform="translate(64 60) scale(.34)">' + import.meta.env.WORDMARK + '</g>',
    '<text font-family="IBM Plex Mono" font-size="30" x="1136" y="92" text-anchor="end" fill="' +
      mint +
      '">' +
      year +
      ' / GITHUB RECAP</text>',
    '<text font-family="Inter Tight" font-weight="900" font-size="' +
      size +
      '" x="60" y="257" letter-spacing="-2" fill="' +
      paper +
      '">' +
      title +
      '</text>',
    '<text font-family="IBM Plex Mono" font-size="' +
      (stats.length > 45 ? 29 : 35) +
      '" x="64" y="340" fill="' +
      mint +
      '">' +
      stats +
      '</text>',
    grid,
    '</svg>',
  ].join('')
  const renderer = await Resvg.async(svg, { font: { fontBuffers: fonts, loadSystemFonts: false } })
  try {
    const image = renderer.render()
    try {
      return image.asPng()
    } finally {
      image.free()
    }
  } finally {
    renderer.free()
  }
}
