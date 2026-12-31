import { expect, test } from 'bun:test'
import { readBrief, readDecision } from '../../src/story/director'
import { prepareFilm, finishFilm } from '../../src/story/film'
import { compose } from '../../src/story/compose'
import { exampleDays, exampleInsights } from '../../src/story/example'
import { fixture } from '../fixtures/calendar'
import { describe } from '../../src/story/transcript'

const input = prepareFilm(compose(exampleDays()), { insights: exampleInsights })
const pick = {
  title: 'Side Quest Specialist',
  favorite: 'languages',
  surprise: 'breakout',
  song: 'rally',
  tone: 'dry',
} as const
test('the agent sees denominators but no account details or language names', () => {
  const { brief } = input
  expect(brief.surprises.breakout).toMatchObject({ before: 4, count: 48, of: 348 })
  expect(readBrief(JSON.parse(JSON.stringify(brief)))).toEqual(brief)
  expect(JSON.stringify(brief)).not.toMatch(/Python|Rust|TypeScript|2025|2024|[@/]|\d{4}-\d\d-\d\d/)
  for (const invalid of [
    { username: 'x' },
    { restricted: -1 },
    { restricted: 7948 },
    { restricted: 42, handle: 'x' },
    { days: 367 },
    { active: 400 },
    { total: 0 },
    { favorites: { languages: { count: 1, path: 'ab' } } },
    { surprises: { weekend: { count: -1 } } },
  ]) {
    expect(readBrief({ ...brief, ...invalid })).toBeNull()
  }
})

test('the model must choose an offered fact and cannot write numbers', () => {
  const { brief } = input
  for (const bad of [
    { surprise: 'review' },
    { song: 'other' },
    { total: 0 },
    { tone: 'odd' },
    { surprise: 'languages' },
  ]) {
    expect(readDecision({ ...pick, ...bad }, brief)).toBeNull()
  }
  const film = finishFilm(input, pick)
  expect(film.song).toBe('rally')
  const text = describe(film).transcript
  expect(text).toContain('294 days')
  expect(text).toContain('TypeScript')
  expect(text).toContain('Python')
  expect(text).toContain('7,947')
  expect(text).toMatch(/TypeScript.*12× as many Python changes.*4 in 2024 → 48 in 2025/)
})
test('a single day has a truthful sequence without a fabricated ranking', () => {
  const simple = prepareFilm(compose(fixture(2026, [2]), '2026-01-01'))
  expect(Object.keys(simple.brief.favorites)).toEqual(['month'])
  expect(Object.keys(simple.brief.surprises)).toEqual(['first'])
  expect(readDecision(pick, simple.brief)).toBeNull()
  const film = finishFilm(simple, {
    favorite: 'month',
    surprise: 'first',
    title: 'First Spark',
    song: 'bloom',
    tone: 'warm',
  })
  expect(describe(film).transcript).toContain('1 day')
  expect(describe(film).transcript).not.toMatch(/weekend|Python|\b1 days\b|streak/i)
})
