import { expect, test } from 'bun:test'
import { compose } from '../../src/story/compose'
import { exampleDays } from '../../src/story/example'
import { prepareFilm, finishFilm } from '../../src/story/film'
import type { Period, Activity } from '../../src/calendar/evidence'
import { syntheticPeriod, syntheticPrevious } from '../fixtures/evidence'

const story = compose(exampleDays())
const prepare = (current: Period, previous: Period | null = syntheticPrevious) =>
  prepareFilm(story, { insights: { version: 1, current, previous } }).brief

test('a partial search removes all change claims; missing files remove only language claims', () => {
  const current = { ...syntheticPeriod, filesComplete: false, projects: 25 }
  const partial = prepare(current)
  expect(partial.favorites.languages).toBeUndefined()
  expect(partial.favorites.projects).toEqual({ count: 25, of: 100 })
  expect(partial.surprises.repair).toEqual({ count: 12, of: 100, peak: 7 })
  expect(partial.surprises.guest).toBeUndefined()
  expect(partial.surprises.breakout).toBeUndefined()
  expect(prepare({ ...current, searchComplete: false })).toEqual(prepareFilm(story).brief)
})
test('ties remove superlatives and a duet needs independent changes in both languages', () => {
  const current = {
    ...syntheticPeriod,
    files: { ts: 48, python: 48, go: 5, js: 1, rust: 5 },
    repairWeekdays: [0, 1, 1, 0, 5, 5, 0],
  }
  const past = { ...syntheticPrevious, files: { ...syntheticPrevious.files, ts: 4 } }
  const tied = prepare(current, past)
  expect(tied.favorites.languages).toBeUndefined()
  expect(tied.surprises.breakout).toBeUndefined()
  expect(tied.surprises.guest).toBeUndefined()
  expect(tied.surprises.repair).toEqual({ count: 12, of: 100 })
  expect(tied.surprises.duet).toBeUndefined()
  const duets = [{ a: 'ts' as const, b: 'python' as const, hits: 12 }]
  expect(prepare({ ...current, duets }, null).surprises.duet).toEqual({ count: 12, of: 100 })
})
test('more changes with a lower share do not earn a breakout', () => {
  const current = { ...syntheticPeriod, files: { ...syntheticPeriod.files, python: 21 } }
  const past = {
    ...syntheticPrevious,
    merged: 40,
    files: { ...syntheticPrevious.files, python: 10 },
  }
  expect(prepare(current, past).surprises.breakout).toBeUndefined()
})
test('isolated Saturdays do not count as full weekends', () => {
  const days = exampleDays().map((d) =>
    new Date(d.date).getUTCDay() === 0 ? { ...d, count: 0, level: 0 } : d,
  )
  expect(prepareFilm(compose(days)).brief.surprises.weekend).toBeUndefined()
})
test('the CLI labels samples, groups by project, and avoids claims without coverage', () => {
  const activity: Activity = {
    merged: 200,
    checked: 100,
    fix: 11,
    hotfix: 1,
    weekdays: [0, 1, 1, 1, 7, 2, 0],
    languages: [
      ['Python', 34],
      ['TypeScript', 77],
    ],
    previous: { commits: 50, repos: 1, languages: [['TypeScript', 50]] },
  }
  const extras = { commits: 111, repos: 3, opened: 12, reviews: 9, issues: 4, restricted: 0 }
  const input = prepareFilm(story, { activity, extras: { ...extras, restricted: 7800 } })
  expect(input.brief.restricted).toBe(7800)
  expect(input.brief.surprises.repair?.pool).toBe(200)
  expect(input.features.find((f) => f.kind === 'languages')?.slide.join(' ')).toContain(
    '111 visible',
  )
  expect(input.brief.surprises.guest).toEqual({ count: 34, of: 111, before: 0, priorOf: 50 })
  expect(input.brief.surprises.repair).toEqual({ count: 12, of: 100, peak: 7, pool: 200 })
  const film = finishFilm(input, {
    favorite: 'languages',
    surprise: 'repair',
    title: 'Repair Crew',
    tone: 'dry',
    song: 'radar',
  })
  expect(film.evidence).toContain('100 of 200')
  expect(film.evidence).toContain('primary language')
  expect(film.evidence).toContain('1 had a hotfix')
  expect(
    prepareFilm(story, { activity, extras: { ...extras, commits: 112 } }).brief.favorites.languages,
  ).toBeUndefined()
  expect(
    prepareFilm(story, { activity: { ...activity, previous: null }, extras }).brief.surprises.guest,
  ).toBeUndefined()
})

test('weekend activity and working both days are separate claims over complete pairs', () => {
  const { brief } = prepareFilm(story)
  expect(brief.favorites.weekendActivity).toEqual({ count: 42, of: 52 })
  expect(brief.surprises.weekend).toEqual({ count: 22, of: 52 })
})
