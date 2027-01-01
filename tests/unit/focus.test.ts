import { expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'
import { quickCommand } from '../../src/calendar/command'
import { FocusError, focuses } from '../../src/calendar/focus'
import { importCalendar } from '../../src/calendar/import'
import { compose } from '../../src/story/compose'
import { readBrief, readDecision } from '../../src/story/director'
import { exampleDays, exampleInsights } from '../../src/story/example'
import { finishFilm, prepareFilm } from '../../src/story/film'
import { readPublication } from '../../src/server/publication'
import { publishable, replay } from '../../src/story/publication'
import { recut } from '../../src/story/recut'
import { describe } from '../../src/story/transcript'

const story = compose(exampleDays())
const detailed = {
  insights: exampleInsights,
  work: { opened: 409, issues: 31, reviewed: 57, reviews: 61 },
  prior: {
    start: '2024-01-01',
    end: '2024-12-31',
    total: 2406,
    active: 179,
    work: { opened: 190, issues: 7, reviewed: 23, reviews: 27 },
  },
}
const combinations = Array.from({ length: 2 ** focuses.length - 1 }, (_, i) =>
  focuses.filter((_, bit) => (i + 1) & (1 << bit)),
)

test('each command requests just the selected GitHub data and the calendar', () => {
  for (const topics of combinations) {
    const cmd = quickCommand(2024, '2024-02-29', topics)
    expect(cmd).toContain('contributionCalendar')
    expect(cmd.includes('primaryLanguage')).toBe(topics.includes('languages'))
    expect(cmd.includes('reviewed-by:')).toBe(topics.includes('reviews'))
    expect(cmd.includes('is:issue')).toBe(topics.includes('pulls'))
    expect(cmd.includes('title')).toBe(topics.includes('fixes'))
    expect(cmd.includes('2023-02-28')).toBe(topics.includes('comparison'))
    expect(cmd).not.toMatch(/login|filePath|repository\{name|[\r\n]/)
  }
  expect(quickCommand(2025, undefined, ['rhythm'])).not.toMatch(/search\(|author|repository|2024-/)
  expect(() => quickCommand(2025, undefined, [])).toThrow(FocusError)
  expect(() => quickCommand(2008, undefined, ['comparison'])).toThrow(FocusError)
})

test('the same full scan can support any selection without leaking omitted topics', () => {
  for (const topics of combinations) {
    const input = prepareFilm(story, detailed, topics)
    const { brief } = input
    expect(readBrief(brief)).toEqual(brief)
    expect(JSON.stringify(brief)).not.toMatch(/Python|2024-|TypeScript/)
    expect(!!brief.surprises.comparison).toBe(topics.includes('comparison'))
    expect(!!brief.surprises.streak).toBe(topics.includes('rhythm'))
    expect(!!brief.surprises.review).toBe(topics.includes('reviews'))
    expect(!!brief.surprises.repair).toBe(topics.includes('fixes'))
    expect(!!brief.surprises.pulls).toBe(topics.includes('pulls'))
    expect(!!brief.favorites.languages).toBe(topics.includes('languages'))
    if (!topics.includes('comparison'))
      expect(JSON.stringify(brief)).not.toMatch(/before|priorOf|guest|breakout/)
    for (const twist of input.twists) {
      const film = finishFilm(input, {
        favorite: input.features[0]!.kind,
        surprise: twist.kind,
        title: 'Friendly Builder',
        tone: 'warm',
        song: 'rally',
      })
      const cut = readPublication(JSON.parse(JSON.stringify(publishable(film))))
      if (!cut)
        throw new Error('Invalid publication for ' + topics.join(', ') + ' with ' + twist.kind)
      const published = replay(cut)
      expect(describe(published)).toEqual(describe(film))
      const { next } = recut(published)
      expect(readBrief(next)).toEqual(next)
      const text = [describe(film).transcript, film.evidence, JSON.stringify(film.comparison)].join(
        ' ',
      )
      if (!topics.includes('languages'))
        expect(text).not.toMatch(/language|TypeScript|Python|duet/i)
      if (!topics.includes('reviews')) expect(text).not.toMatch(/review/i)
      if (!topics.includes('fixes')) expect(text).not.toMatch(/bug patrol|hotfix|marked as fixes/i)
      if (!topics.includes('pulls'))
        expect(text).not.toMatch(
          /Changes proposed|Changes merged|Issues opened|projects accepted|projects with my contributions/i,
        )
      if (!topics.includes('rhythm'))
        expect(text).not.toMatch(/streak|days in a row|weekend|busiest weekday|a week\./i)
      if (!topics.includes('comparison')) expect(text).not.toContain('2024')
      const labels = film.scenes.map((s) => s.label)
      expect(new Set(labels).size).toBe(labels.length)
      expect(film.scenes.at(-3)?.slide).toEqual(twist.reveal)
      expect(labels.length).toBeLessThanOrEqual(12)
    }
  }
})

function fromScope(scope: unknown) {
  const data = {
    days: [
      ['2025-01-01', 2, 'FI'],
      ['2025-01-02', 0, 'NO'],
    ],
    totalContributions: 2,
    scope,
  }
  return importCalendar(new File([JSON.stringify(data)], 'test.json'), 2025, '2025-01-02')
}
const reviews = { reviewed: 7, before: null }
const fixes = { merged: 120, checked: 92, fix: 4, hotfix: 1, weekdays: [0, 0, 0, 1, 1, 1, 2] }

test('a focused result supports narrower cuts and rejects unrelated decisions', async () => {
  const data = await fromScope({ reviews, fixes })
  const sample = compose(data.days)
  const { brief } = prepareFilm(sample, data)
  expect(brief.surprises).toEqual({ review: { count: 7 }, repair: { count: 5, of: 92, pool: 120 } })
  const second = prepareFilm(sample, data, ['reviews'])
  expect(second.brief.surprises).toEqual({ review: { count: 7 } })
  expect(
    readDecision(
      { title: 'Fix Patrol', favorite: 'overview', surprise: 'repair', song: 'rally', tone: 'dry' },
      second.brief,
    ),
  ).toBeNull()
  expect(() => prepareFilm(sample, data, ['pulls'])).toThrow(/updated command.*Pull requests/)
  expect(prepareFilm(sample, data, ['rhythm']).brief.surprises.first?.count).toBe(2)
  expect(() =>
    prepareFilm(sample, { scope: { reviews: { reviewed: 0, before: null } } }, ['reviews']),
  ).toThrow(/no review activity/)
})

test('unknown keys, mixed periods and contradictory samples stay outside the director', async () => {
  for (const scope of [
    {},
    { rhythm: false },
    { reviews, username: 'private' },
    { reviews: { ...reviews, name: 'private' } },
    { reviews: { ...reviews, before: 5 } },
    { fixes: { ...fixes, checked: 101 } },
    { fixes: { ...fixes, weekdays: [0, 0, 0, 0, 0, 0, 0] } },
    { fixes, pulls: { current: { opened: 17, issues: 2, merged: 5 }, previous: null } },
    {
      languages: {
        current: {
          repos: 2,
          commits: 2,
          languages: [
            ['Go', 1],
            ['Go', 1],
          ],
        },
        previous: null,
      },
    },
    { comparison: { start: '2024-01-01', end: '2024-01-02', total: 2, active: 1 }, reviews },
  ])
    await rejects(fromScope(scope), /inconsistent activity/)
})

test('a focused comparison includes only the requested metrics with a verified baseline', () => {
  function labels(selected: Parameters<typeof prepareFilm>[2]) {
    const input = prepareFilm(story, detailed, selected)
    const film = finishFilm(input, {
      favorite: input.features[0]!.kind,
      surprise: 'comparison',
      title: 'Another Chapter',
      song: 'rally',
      tone: 'warm',
    })
    return film.comparison?.rows.map((r) => r.label)
  }
  expect(labels(['comparison', 'reviews', 'fixes'])).toEqual([
    'Contributions',
    'Active days',
    'Code reviews',
    'Fixes by title',
  ])
  expect(labels(['comparison'])).toEqual(['Contributions', 'Active days'])
})
