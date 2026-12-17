import type { APIRoute } from 'astro'
import { site as product } from '../config/site'

export const GET: APIRoute = ({ site }) => {
  const lines = [
    '# ' + product.name,
    '',
    '> ' + product.description,
    '',
    'One green square represents one date with activity. Multiple contributions can occur on the same date. The calendar does not measure hours worked.',
    '',
    '## Public pages',
    '',
    '- [Create a video](' +
      site +
      '): Enter a GitHub username and year, or import a local JSON calendar.',
    '- [How it works](' +
      new URL('/how-it-works', site) +
      '): See the rules for dates, streaks, private activity and MP4 export.',
    '- [Example](' +
      new URL('/example', site) +
      '): Try six animated styles and six original tracks. Read the example transcript.',
    '- [Privacy](' + new URL('/privacy', site) + '): Learn which data stays on the device.',
    '',
  ]
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
