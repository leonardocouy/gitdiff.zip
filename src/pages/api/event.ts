import type { APIRoute } from 'astro'
import { env, waitUntil } from 'cloudflare:workers'
import { readEvent, canMeasure } from '../../analytics/events'
import { readPost, reply } from '../../server/http'
import { capture } from '../../server/posthog'

export const prerender = false
export const POST: APIRoute = async ({ request, site }) => {
  const data = readEvent(await readPost(request))
  if (!data) return reply({ error: 'invalid' }, 400)
  const privacy = {
    doNotTrack: request.headers.get('DNT'),
    globalPrivacyControl: request.headers.get('Sec-GPC') === '1',
  }
  const token = env.POSTHOG_PROJECT_TOKEN
  if (!token && import.meta.env.DEV)
    console.warn(
      'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured',
    )
  if (!token || !site || !canMeasure(new URL(request.url).origin, site.origin, privacy))
    return reply({ accepted: false })
  const key = request.headers.get('cf-connecting-ip') ?? 'local'
  const { success } = await env.EVENT_LIMIT.limit({ key })
  if (!success) return reply({ error: 'limited' }, 429, '60')
  waitUntil(capture(token, data).catch(() => console.warn('Anonymous analytics delivery failed.')))
  return reply({ accepted: true }, 202)
}
