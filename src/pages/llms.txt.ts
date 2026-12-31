import type { APIRoute } from 'astro'
import { repository, site as product } from '../config/site'

export const GET: APIRoute = ({ site }) => {
  const lines = [
    '# ' + product.name,
    '',
    '> ' + product.description,
    '',
    'Copy one GitHub CLI command and paste the result or choose a JSON file. Public usernames work without the CLI.',
    '',
    'Open Story focus before copying the command. All topics start checked. Choose any combination of languages, pull requests and issues, code reviews, fixes, daily rhythm and year-over-year comparisons. The current calendar always supplies the skyline.',
    '',
    'An AI director chooses highlights and music and names the year card. OpenRouter receives topic codes and numeric summaries. The browser draws the story locally. Use Change focus to try a new cut from the same data.',
    '',
    'Save a full MP4, an individual scene or a still image. Share cards creates a ZIP of nine PNGs for stories, feeds and link previews.',
    '',
    'Comparisons use the same part of the previous year. The GitHub CLI can add up to five languages, pull requests, issues and review activity. A fix marker cannot establish a bug count.',
    '',
    'One green square represents one date with activity. Multiple contributions can occur on the same date. The calendar does not measure hours worked.',
    '',
    '## Public pages',
    '',
    '- [Create a video](' + site + ') lets you import activity or use a public profile.',
    '- [How it works](' +
      new URL('/how-it-works', site) +
      ') explains dates, streaks, privacy, individual PNGs, 4.8-second clips and full MP4 export.',
    '- [Example](' +
      new URL('/example', site) +
      ') shows 12 scenes and a transcript with fictional activity.',
    '- [Privacy](' + new URL('/privacy', site) + ') lists the data each service receives.',
    '',
    '## Open source',
    '',
    '- [Source code](' + repository.url + ') is available under the MIT license.',
    '- [Contribute](' +
      repository.contribute +
      ') explains how to run the example and tests without API keys.',
    '',
  ]
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
