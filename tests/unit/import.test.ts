import { expect, test } from 'bun:test'
import { rejects } from 'node:assert/strict'
import type { Activity } from '../../src/calendar/evidence'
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
  expect((await importCalendar(json(calendar), 2026, today)).days).toEqual([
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
  await rejects(importCalendar(json(calendar), 2025, today), /calendar is for 2026/)
  await rejects(importCalendar(json(calendar), 2026, '2026-01-03'), /through 2026-01-03/)
  await rejects(importCalendar(new File(['oops'], 'bad.json'), 2026, today), /JSON/)
})

test('keeps validated optional counts separate from calendar contributions', async () => {
  const extras = { commits: 2, reviews: 1, opened: 1, issues: 0, restricted: 1, repos: 2 }
  const read = (data: unknown) => importCalendar(json(data), 2026, today)
  expect((await read({ ...calendar, extras })).extras).toEqual(extras)
  for (const section of [
    { extras: null },
    { extras: { ...extras, login: 'x' } },
    { insights: null },
    { paths: [] },
  ]) {
    await rejects(read({ ...calendar, ...section }))
  }
})

test('reads a compact pasted result and rejects inflated sample sizes', async () => {
  const activity: Activity = {
    languages: [['TypeScript', 2]],
    previous: null,
    merged: 12,
    checked: 10,
    fix: 1,
    hotfix: 0,
    weekdays: [0, 0, 0, 0, 0, 1, 0],
  }
  const compact = {
    totalContributions: 4,
    days: [
      ['2026-01-01', 0, 'NO'],
      [today, 4, 'FI'],
    ],
    extras: { commits: 2, reviews: 1, opened: 1, issues: 0, restricted: 1, repos: 2 },
    activity,
  }
  const read = (fields: unknown) => importCalendar(json(fields), 2026, today)
  const valid = await read(compact)
  expect(valid.days.at(-1)?.date).toBe(today)
  expect(valid.activity).toEqual(activity)
  for (const change of [
    { checked: 13 },
    { checked: 0 },
    { weekdays: [0, 1] },
    { title: 'x' },
    { languages: [['TypeScript', -1]] },
  ]) {
    await rejects(read({ ...compact, activity: { ...activity, ...change } }))
  }
  await rejects(
    read({
      ...compact,
      days: [
        ['2026-01-01', 0, 'NO'],
        [today, 4, '??'],
      ],
    }),
  )
})

test('comparisons require matching cutoffs and keep review submissions separate from reviewed PRs', async () => {
  const prior = { start: '2025-01-01', end: '2025-01-02', total: 3, active: 2 }
  const work = { opened: 2, issues: 1, reviewed: 2, reviews: 3 }
  const read = (fields: unknown) => importCalendar(json(fields), 2026, today)
  const result = await read({ ...calendar, prior, work })
  expect(result.prior).toEqual(prior)
  expect(result.work).toEqual(work)
  for (const fields of [
    { prior: { ...prior, end: '2025-12-31' } },
    { prior: { ...prior, active: 3 } },
    { prior: { ...prior, active: 0 } },
    { prior: { ...prior, work: { ...work, reviewed: 5 } } },
    { work: { ...work, reviews: 1 } },
    { work: { ...work, reviewed: 0 } },
    { work: { ...work, reviewed: -1 } },
    { work: { ...work, title: 'sensitive' } },
    { work: { ...work, reviews: 3.7 } },
  ])
    await rejects(read({ ...calendar, ...fields }), /inconsistent/)
})
