import { expect, test } from 'bun:test'
import { direct } from '../../src/server/director'
import type { Brief } from '../../src/story/director'

const brief: Brief = {
  total: 1340,
  active: 201,
  days: 365,
  favorites: { month: { count: 29, of: 31 } },
  surprises: { weekend: { count: 15, of: 52 } },
}
const valid = {
  title: 'Weekend Regular',
  favorite: 'month',
  surprise: 'weekend',
  song: 'weekend',
  tone: 'playful',
} as const
async function run(choice: unknown) {
  let payload!: {
    messages: { content: string }[]
    provider: { zdr: boolean }
    response_format: { json_schema: { schema: { properties: { song: { enum: string[] } } } } }
  }
  const result = await direct({
    brief,
    token: 'synthetic-test',
    signal: new AbortController().signal,
    send: async (request) => {
      payload = (await request.json()) as typeof payload
      return Response.json({ choices: [{ message: { content: JSON.stringify(choice) } }] })
    },
  })
  return { payload, result }
}

test('the director gives the provider only validated aggregate data and stops invented claims', async () => {
  const { payload, result } = await run(valid)
  expect(payload.provider.zdr).toBe(true)
  expect(JSON.parse(payload.messages.at(-1)!.content)).toEqual(brief)
  expect(result).toEqual(valid)
  expect((await run({ ...valid, surprise: 'guest' })).result).toBeNull()
  expect((await run({ ...valid, extra: 'invented' })).result).toBeNull()
})

test('the default gives the film Full Tilt and invalid scores still fail', async () => {
  const { payload, result } = await run({ ...valid, song: 'default' })
  const options = payload.response_format.json_schema.schema.properties.song.enum
  expect(options).toContain('default')
  expect(options).toContain('weekend')
  expect(result).toEqual({ ...valid, song: 'rally' })
  expect((await run({ ...valid, song: 'unknown' })).result).toBeNull()
  expect((await run({ ...valid, song: undefined })).result).toBeNull()
})

test('a provider error does not leak its response to the browser', async () => {
  const result = await direct({
    brief,
    token: 'synthetic-test',
    signal: new AbortController().signal,
    send: async () => new Response('private upstream diagnostic', { status: 429 }),
  })
  expect(result).toBeNull()
})
