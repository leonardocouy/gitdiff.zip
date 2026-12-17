import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { lookupInput, requestCalendar } from '../../server/github'
import { readPost, reply } from '../../server/http'

export const prerender = false
export const POST: APIRoute = async ({ request }) => {
  const input = lookupInput(await readPost(request))
  if (!input) return reply({ error: 'invalid' }, 400)
  const key = request.headers.get('cf-connecting-ip') ?? 'local'
  const { success } = await env.CALENDAR_LIMIT.limit({ key })
  if (!success) return reply({ error: 'limited' }, 429, '60')
  return requestCalendar(input)
}
