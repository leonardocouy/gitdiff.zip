import { expect, test } from 'bun:test'
import { validateCalendar, yearRange, type Day } from '../../src/calendar/validate'
import { summarize } from '../../src/calendar/summarize'

const example: Day[] = [
  { date: '2026-01-01', count: 0, level: 0 },
  { date: '2026-01-02', count: 2, level: 1 },
  { date: '2026-01-03', count: 8, level: 3 },
  { date: '2026-01-04', count: 0, level: 0 },
]
test('a Sunday gap ends the Saturday run', () => {
  expect(summarize(example)).toMatchObject({
    active: 2,
    total: 10,
    saturdays: 1,
    sundays: 0,
    currentRun: 0,
    longestRun: 2,
  })
})
test('a complete range includes Jan 1 and represents the selected year only', () => {
  expect(yearRange(2028, '2028-01-01')).toEqual({ start: '2028-01-01', end: '2028-01-01' })
  expect(yearRange(2028, '2029-03-10').end).toBe('2028-12-31')
  expect(() => yearRange(2029, '2028-12-31')).toThrow()
})
test('leap day counts as one date even at negative UTC offsets', () => {
  const days = Array.from({ length: 366 }, (_, i) => ({
    date: new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10),
    count: 1,
    level: 1,
  }))
  const valid = validateCalendar(days, 366, { start: '2028-01-01', end: '2028-12-31' })
  expect(valid[59]?.date).toBe('2028-02-29')
  expect(summarize(valid)).toMatchObject({
    active: 366,
    longestRun: 366,
    saturdays: 53,
    sundays: 53,
  })
})
test('invalid or incomplete calendars cannot become plausible videos', () => {
  const range = { start: '2026-01-01', end: '2026-01-04' }
  for (const input of [
    [],
    [...example, example[0]],
    example.slice(1),
    example.slice().reverse(),
    ...[
      { count: -1 },
      { date: '2026-02-30' },
      { date: '2026-01-02' },
      { level: 5 },
      { count: 1.5 },
      { level: 0 },
      { count: 0 },
    ].map((change) => example.map((d, i) => (i === 2 ? { ...d, ...change } : d))),
  ])
    expect(() => validateCalendar(input, 10, range)).toThrow()
  expect(() => validateCalendar(example, 11, range)).toThrow()
})
