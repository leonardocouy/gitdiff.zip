import { expect, spyOn, test } from 'bun:test'
import { capture } from '../../src/server/posthog'
import { readEvent, canMeasure } from '../../src/analytics/events'

const visit = crypto.randomUUID()
const at = Date.now()

test('accepts a single known event and an ephemeral visit ID', () => {
  expect(readEvent({ event: 'export_completed', visit, at })).toEqual({
    event: 'export_completed',
    visit,
    at,
  })
})
test('rejects profiles, URLs, raw errors, and nonrandom IDs', () => {
  for (const input of [
    { event: 'identify', visit, at },
    { event: 'export_completed', visit, at: at + 600000 },
    { event: 'export_completed', visit, at: at - 600000 },
    { event: 'export_completed', visit, at: 'today' },
    { event: 'recap_ready', visit: '@octocat', at },
    { event: 'export_completed', visit, at, username: 'octocat' },
    { event: 'lookup_failed', visit, at, error: 'raw error' },
    { event: 'download_requested', visit, at, url: 'https://example.com' },
    null,
    {},
  ])
    expect(readEvent(input)).toBeNull()
})
test('does not measure local builds, other origins or privacy opt-outs', () => {
  const origin = 'https://app.example'
  expect(canMeasure(origin, origin, {})).toBe(true)
  for (const pref of [{ globalPrivacyControl: true }, { doNotTrack: '1' }])
    expect(canMeasure(origin, origin, pref)).toBe(false)
  expect(canMeasure('http://localhost:4321', 'http://localhost:4321', {})).toBe(false)
  expect(canMeasure('https://other.example', origin, {})).toBe(false)
})

test('PostHog keeps the validated action time when requests reach it out of order', async () => {
  let payload: unknown
  const transport = spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ results: {} }))
  try {
    await capture('phc_test_only', { event: 'export_completed', visit, at })
    const request = new Request(...transport.mock.calls[0]!)
    const bytes = new Uint8Array(await request.arrayBuffer())
    const body = request.headers.get('content-encoding') === 'gzip' ? Bun.gunzipSync(bytes) : bytes
    payload = JSON.parse(new TextDecoder().decode(body))
  } finally {
    transport.mockRestore()
  }
  expect(payload).toMatchObject({
    batch: [
      {
        event: 'export_completed',
        timestamp: new Date(at).toISOString(),
        options: { process_person_profile: false, disable_skew_correction: true },
      },
    ],
  })
})
