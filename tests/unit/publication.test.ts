import { expect, test } from 'bun:test'
import { readPublication } from '../../src/server/publication'
import { publishable, replay } from '../../src/story/publication'
import { recut, draft } from '../../src/story/recut'
import { exampleFilm } from '../../src/story/example'
import { compose } from '../../src/story/compose'
import { prepareFilm } from '../../src/story/film'
import { readBrief, readDecision } from '../../src/story/director'
import { fixture } from '../fixtures/calendar'

const film = exampleFilm()
const cut = publishable(film)
test('reject broken scenes and private fields before a link can be stored', () => {
  const replace = (i: number, art: unknown) =>
    cut.scenes.map((scene, index) => (index === i ? { ...scene, art } : scene))
  for (const invalid of [
    { scenes: [] },
    { days: film.story.days },
    { levels: '0'.repeat(365) },
    { levels: '1'.repeat(366) },
    { run: [365, 1] },
    { song: 'https://example.org/score' },
    { scenes: replace(3, { kind: 'chart', period: 'month', peak: 2, values: [] }) },
    {
      scenes: replace(6, { kind: 'feature', feature: { kind: 'languages', count: 1, ranks: [] } }),
    },
    {
      scenes: replace(7, {
        kind: 'angle',
        angle: { kind: 'repair', marks: { before: 23, after: 4 } },
      }),
    },
    {
      scenes: replace(10, {
        kind: 'card',
        title: '<script>alert(1)</script>',
        weeks: 1,
        showRun: true,
      }),
    },
    { scenes: cut.scenes.map((scene) => ({ ...scene, evidence: 'private note' })) },
  ])
    expect(readPublication({ ...cut, ...invalid })).toBeNull()
})

test('reopened cuts can change the question, featured scene and score without adding private facts', () => {
  const saved = recut(replay(cut))
  expect(saved.next.surprises.breakout).toBeUndefined()
  expect(saved.next.surprises.repair).toEqual({ count: 83 })
  expect(JSON.stringify(saved.next)).not.toMatch(/Side Quest|TypeScript|Python|2025-|2024-|Oct 26/)
  const next = saved.apply({
    favorite: 'overview',
    surprise: 'repair',
    tone: 'warm',
    song: 'radar',
    title: 'Patch Party',
  })
  expect(next.film.scenes.at(-3)?.label).toBe('Fixes')
  expect(next.film.scenes[0]?.slide).toEqual(['Who’s on', 'bug patrol?'])
  expect(next.film.scenes.map((s) => s.label).sort()).toEqual(
    film.scenes.map((s) => s.label).sort(),
  )
  expect(saved.film.title).toBe('Side Quest Specialist')
  expect(next.film.story.summary.total).toBe(film.story.summary.total)
  expect(readPublication(publishable(next.film))).not.toBeNull()
})

test('a single active day keeps its only fact and must get a different track', () => {
  const input = prepareFilm(compose(fixture(2025, [17])))
  const original = {
    title: 'Day One',
    song: 'rally',
    favorite: 'month',
    surprise: 'first',
    tone: 'dry',
  } as const
  const { next } = draft(input, original)
  expect(readBrief(next)).toEqual(next)
  expect(readBrief({ ...next, previousSong: 'Some name' })).toBeNull()
  expect(readDecision(original, next)).toBeNull()
  expect(readDecision({ ...original, song: 'bloom' }, next)?.surprise).toBe('first')
})
