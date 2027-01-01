import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { loadRecap } from '../../../server/recaps'

export const prerender = false
export const GET: APIRoute = async ({ params }) => {
  const entry = await loadRecap(env.RECAPS, params.slug!)
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    'X-Content-Type-Options': 'nosniff',
  })
  if (!entry || params.revision !== String(entry.revision))
    return new Response(null, { status: 404, headers })
  const { preview } = await import('../../../server/preview')
  const png = await preview(entry.cut)
  headers.set('Content-Type', 'image/png')
  return new Response(new Uint8Array(png), { headers })
}
