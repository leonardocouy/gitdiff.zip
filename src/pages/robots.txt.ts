import type { APIRoute } from 'astro'

export const GET: APIRoute = ({ site }) => {
  const rules = import.meta.env.INDEXABLE ? 'Allow: /\nDisallow: /api/' : 'Disallow: /'
  return new Response(
    ['User-agent: *', rules, '', 'Sitemap: ' + new URL('/sitemap-index.xml', site), ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  )
}
