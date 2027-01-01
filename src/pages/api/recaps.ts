import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { readPost, reply } from '../../server/http'
import { writeRecap } from '../../server/recaps'

export const prerender = false

const write: APIRoute = async ({ request }) => {
  const key = request.headers.get('cf-connecting-ip') ?? 'local'
  const { success } = await env.PUBLISH_LIMIT.limit({ key })
  if (!success) return reply({ error: 'limited' }, 429, '60')
  return writeRecap(env.RECAPS, request.method, await readPost(request, 12_288))
}

export { write as POST, write as PUT, write as DELETE }
