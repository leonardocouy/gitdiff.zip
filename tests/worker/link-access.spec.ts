import { test, expect } from '@playwright/test'
import { exampleFilm } from '../../src/story/example'
import { publishable } from '../../src/story/publication'

test('publishing checks access and replaces both the player and the social preview', async ({
  request,
  baseURL,
}) => {
  const endpoint = '/api/recaps'
  const key = crypto.randomUUID()
  const cut = publishable(exampleFilm())
  const headers = { Origin: baseURL! }
  const data = { cut, key, name: 'sample' }
  expect(
    (await request.post(endpoint, { headers: { Origin: 'https://example.org' }, data })).status(),
  ).toBe(400)
  const result = await request.post(endpoint, { headers, data })
  expect(result.status()).toBe(201)
  const link = await result.json()
  const { slug } = link
  const publicPage = await request.get('/' + slug)
  expect(publicPage.status()).toBe(200)
  const source = await publicPage.text()
  expect(source).not.toContain(key)
  expect(source).toContain('Side Quest Specialist')
  const image = '/preview/' + slug + '/1.png'
  expect(source).toContain(image)
  const card = await request.get(image)
  expect(card.headers()['content-type']).toBe('image/png')
  const pixels = await card.body()
  expect([pixels.readUInt32BE(16), pixels.readUInt32BE(20)]).toEqual([1200, 630])
  const other = { ...link, key: crypto.randomUUID() }
  expect((await request.put(endpoint, { headers, data: { ...other, cut } })).status()).toBe(409)
  expect((await request.delete(endpoint, { headers, data: other })).status()).toBe(409)
  const replacement = await request.put(endpoint, {
    headers,
    data: { ...link, key, cut: { ...cut, song: 'arcade' } },
  })
  expect(replacement.ok()).toBe(true)
  expect((await request.put(endpoint, { headers, data: { ...link, key, cut } })).status()).toBe(409)
  expect((await request.get(image)).status()).toBe(404)
  const updated = await replacement.json()
  expect(updated.slug).toBe(slug)
  const latest = '/preview/' + slug + '/2.png'
  expect(await (await request.get('/' + slug)).text()).toContain(latest)
  expect((await request.delete(endpoint, { headers, data: { ...updated, key } })).ok()).toBe(true)
  expect((await request.get(latest)).status()).toBe(404)
  expect((await request.get('/' + slug)).status()).toBe(404)
})
