import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { direct } from '../../server/director'
import { readBrief } from '../../story/director'
import { readPost, reply } from '../../server/http'

export const prerender = false
export const POST: APIRoute = async ({ request }) => {
  const brief = readBrief(await readPost(request))
  if (!brief) return reply({ error: 'invalid' }, 400)
  const token = env.OPENROUTER_API_KEY
  if (!token) return reply({ error: 'unavailable' }, 503)
  const key = request.headers.get('cf-connecting-ip') ?? 'local'
  const { success } = await env.DIRECTOR_LIMIT.limit({ key })
  if (!success) return reply({ error: 'limited' }, 429, '60')
  const result = await direct({ brief, token, signal: request.signal })
  return result ? reply(result) : reply({ error: 'unavailable' }, 502)
}
