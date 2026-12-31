import { expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'
import { readProfile, requestCalendar, lookupInput } from '../../src/server/github'

const today = '2026-01-03'
const range = { start: '2026-01-01', end: today }
const cell = (
  day: number,
  value: string,
  level: number,
) => `<td data-date="2026-01-0${day}" data-level="${level}" id="d${day}"></td>
  <tool-tip for="d${day}">${value} on January ${day}.</tool-tip>`
const html = `<h2 id="js-contribution-activity-description"> 1,002\n contributions in 2026 </h2>
<table><tr>${cell(3, '1 contribution', 1)}${cell(1, '1,001 contributions', 4)}${cell(2, 'No contributions', 0)}${cell(4, 'No contributions', 0)}</tr></table>`
test('normalizes a handle and refuses malformed lookups before requesting GitHub', () => {
  expect(lookupInput({ username: '  @octo-cat ', year: 2026 }, today)).toEqual({
    username: 'octo-cat',
    range,
  })
  for (const username of [
    'a--b',
    '@',
    '@@bob',
    'foo/bar',
    '-a',
    'a-',
    'a'.repeat(40),
    'a b',
    'ab#c',
    42,
  ])
    expect(lookupInput({ username, year: 2026 }, today)).toBeNull()
  for (const year of ['2026', 2007, 2027, null])
    expect(lookupInput({ username: 'octo', year }, today)).toBeNull()
})
test('reads the signed-out calendar in date order and omits future dates', async () => {
  expect(await readProfile(new Response(html), range)).toEqual([
    { date: range.start, count: 1001, level: 4 },
    { date: '2026-01-02', count: 0, level: 0 },
    { date: today, count: 1, level: 1 },
  ])
})
test('an upstream markup change cannot masquerade as inactivity', async () => {
  for (const value of [
    '<html></html>',
    html.replace('1,002', '1'),
    html.replace('2026 </h2>', '2025 </h2>'),
    html.replace('1 contribution on', 'changed on'),
    html.replace('for="d3"', 'for="d2"'),
    html.replace('data-level="1"', 'data-level=""'),
    html.replace('data-date="2026-01-02"', 'data-date="2026-01-01"'),
  ]) {
    await rejects(readProfile(new Response(value), range))
  }
})
test('reports rate limits, missing profiles and upstream failures distinctly', async () => {
  const input = { username: 'octocat', range }
  for (const [status, expected] of [
    [404, 404],
    [429, 429],
    [503, 502],
    [200, 502],
    [301, 502],
  ] as const) {
    const result = await requestCalendar(
      input,
      async () =>
        new Response('private upstream text', { status, headers: { 'retry-after': '31' } }),
    )
    expect(result.status).toBe(expected)
    expect(result.headers.get('Cache-Control')).toBe('private, no-store')
    if (expected === 429) expect(result.headers.get('retry-after')).toBe('31')
    expect(await result.text()).not.toContain('private upstream text')
  }
  const timedOut = await requestCalendar(input, async () => {
    throw new DOMException('slow', 'TimeoutError')
  })
  expect(timedOut.status).toBe(504)
})
test('only requests signed-out GitHub activity without cookies or credentials', async () => {
  const res = await requestCalendar({ username: 'octocat', range }, async (req) => {
    expect(req.url).toMatch(
      /^https:\/\/github.com\/users\/octocat\/contributions\?from=(2025|2026)-01-01&to=\1-12-31$/,
    )
    expect(req.headers.has('cookie') || req.headers.has('authorization')).toBe(false)
    expect(req.redirect).toBe('manual')
    return new Response(html)
  })
  expect(res.status).toBe(200)
  expect(await res.json()).toMatchObject({ total: 1002, range })
})

test('a signed-out comparison excludes activity after the same day last year', async () => {
  const cells = Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10)
    const n = i === 3 ? 80 : i === 2 ? 10 : 0
    return `<td data-date="${date}" data-level="${n ? 3 : 0}" id="d${i}"></td><tool-tip for="d${i}">${n || 'No'} contributions on ${date}.</tool-tip>`
  })
  const page = `<h2 id="js-contribution-activity-description">90 contributions in 2025</h2><table><tr>${cells.join('')}</tr></table>`
  const res = await requestCalendar(
    { username: 'octocat', range },
    async (req) => new Response(req.url.includes('2025') ? page : html),
  )
  expect(await res.json()).toMatchObject({
    total: 1002,
    prior: { start: '2025-01-01', end: '2025-01-03', active: 1, total: 10 },
  })
})
