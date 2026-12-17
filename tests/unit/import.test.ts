import { expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'
import { importCalendar } from '../../src/calendar/import'

const today = '2026-01-02'
const calendar = {
  totalContributions: 4,
  weeks: [
    {
      contributionDays: [
        { date: '2026-01-01', contributionCount: 0, contributionLevel: 'NONE' },
        { date: today, contributionCount: 4, contributionLevel: 'FIRST_QUARTILE' },
      ],
    },
  ],
}
const json = (value: unknown) => new File([JSON.stringify(value)], 'activity.json')
test('reads GitHub viewer aggregates locally up to the selected cutoff', async () => {
  expect(await importCalendar(json(calendar), 2026, today)).toEqual([
    { date: '2026-01-01', count: 0, level: 0 },
    { date: today, count: 4, level: 1 },
  ])
})
test('rejects oversized, incomplete and mismatched data, including partial GraphQL errors', async () => {
  await rejects(
    importCalendar(new File([' '.repeat(256 * 1024 + 1)], 'large.json'), 2026, today),
    /256/,
  )
  for (const input of [
    null,
    [],
    {},
    { ...calendar, errors: [{ message: 'denied' }] },
    { ...calendar, weeks: [{}] },
    { ...calendar, totalContributions: 0 },
    {
      ...calendar,
      weeks: [
        {
          contributionDays: [
            { date: '2026-01-01', contributionCount: 4, contributionLevel: 'unknown' },
          ],
        },
      ],
    },
  ]) {
    await rejects(importCalendar(json(input), 2026, today))
  }
  await rejects(importCalendar(json(calendar), 2025, today))
  await rejects(importCalendar(json(calendar), 2026, '2026-01-03'))
  await rejects(importCalendar(new File(['oops'], 'bad.json'), 2026, today), /JSON/)
})
