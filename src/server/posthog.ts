import { PostHog } from 'posthog-node'
import type { VisitEvent } from '../analytics/events'

export async function capture(token: string, { event, visit, at }: VisitEvent) {
  const client = new PostHog(token, {
    host: 'https://us.i.posthog.com',
    disableGeoip: true,
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 2500,
    fetchRetryCount: 0,
  })
  await client.captureImmediate({
    event,
    distinctId: visit,
    timestamp: new Date(at),
    options: { process_person_profile: false, disable_skew_correction: true },
    properties: { environment: import.meta.env.PRODUCTION ? 'production' : 'staging' },
  })
}
