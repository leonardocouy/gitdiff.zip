import type { APIRoute } from 'astro'
import { repository, site as product } from '../config/site'

export const GET: APIRoute = ({ site }) => {
  const lines = [
    '# ' + product.name,
    '',
    '> ' + product.description,
    '',
    'Use a public GitHub username for calendar highlights. For more detail, select GitHub CLI, run the command and paste its JSON output or choose a file.',
    '',
    'All topics start selected under **Choose topics**. You can include languages, pull requests and issues, reviews, fixes, daily rhythm and year comparisons. The calendar always supplies the skyline.',
    '',
    'Selecting **Create my video** sends topic codes and counts to OpenRouter. AI picks the highlights, tone and music and names the year card. Your browser reads imported JSON and renders the video locally.',
    '',
    'Select **Change topics** to reuse an import. Export the full MP4 or a single scene, save a PNG or download 9 images from **Share cards**.',
    '',
    'Each green square marks an active day. The calendar cannot measure hours worked. Comparisons cover matching dates. A fix marker in a title cannot prove how many bugs a change fixed.',
    '',
    '## Public pages',
    '',
    '- [Create a video](' + site + ') lets you import activity or use a public profile.',
    '- [How it works](' +
      new URL('/how-it-works', site) +
      ') explains dates, streaks, topics and file formats.',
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
