import { test, expect } from 'bun:test'
import { compose } from '../../src/story/compose'
import { fixture } from '../fixtures/calendar'

test('the first longest streak wins a tie in a past year', () => {
  const story = compose(fixture(2024, [1, 2, 0, 3, 1]), '2026-01-01')
  expect(story.run.map((d) => d.date)).toEqual(['2024-01-01', '2024-01-02'])
  expect(story.ongoing).toBeFalse()
})
test('the current streak takes precedence over an earlier record', () => {
  const story = compose(fixture(2026, [1, 1, 1, 0, 1, 1]), '2026-01-06')
  expect(story.run.map((d) => d.date)).toEqual(['2026-01-05', '2026-01-06'])
  expect(story.ongoing).toBeTrue()
})
test('handle the smallest visible histories and an empty year', () => {
  expect(() => compose(fixture(2026, [0]), '2026-01-01')).toThrow(/visible/)
  const one = compose(fixture(2026, [1]), '2026-01-01')
  expect(one.highlights[0]?.title).toBe('Jan 1')
  expect(one.focus).toBe('first')
  const scattered = compose(fixture(2024, [1, 0, 4, 0, 1]), '2024-01-05')
  expect(scattered.highlights[0]?.title).toBe('January')
  expect(scattered.focus).toBe('busiest')
  expect(scattered.run[0]?.date).toBe('2024-01-03')
})
test('all 54 columns fit, including an odd number of weekend dates', () => {
  const story = compose(fixture(2028, Array(366).fill(1)), '2029-01-01')
  expect(story.days).toHaveLength(366)
  expect(story.highlights.map((group) => group.title)).toEqual(['53 Saturdays', '53 Sundays'])
  for (const day of story.days) {
    expect(day.x).toBeWithin(100, 980)
    expect(day.y).toBeWithin(800, 1620)
  }
  expect(story.run).toHaveLength(366)
})
test('January 1 alone and a large total keep singular labels and full values', () => {
  const story = compose(fixture(2026, [1234567]), '2026-01-01')
  expect(story.summary.total).toBe(1234567)
  expect(story.daysLabel).toBe('1 day')
})
