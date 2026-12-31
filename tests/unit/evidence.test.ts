import { test, expect } from 'bun:test'
import { readInsights, previousRange, readExtras } from '../../src/calendar/evidence'
import { repairKind, familiesFor } from '../../scripts/gh/count'
import { syntheticPeriod as current, syntheticPrevious as previous } from '../fixtures/evidence'

const range = { start: current.from, end: current.through }
const insight = { version: 1 as const, current, previous }
test('recognizes a fix marker after a ticket number without treating incidental words as fixes', () => {
  expect(
    [
      'fix(auth)!: retry',
      'HOTFIX: ship',
      '[ABC-5] fix: retry',
      '🐛 hotfix(web):timeout',
      'docs: fix guide',
      'fixture',
      'prefix: label',
      'not-a-fix: skip',
      'fix:',
    ].map(repairKind),
  ).toEqual(['fix', 'hotfix', 'fix', 'hotfix', null, null, null, null, null])
})
test('counts once per change and skips misleading paths', () => {
  const paths = ['a.ts', 'ui/b.tsx', 'README.md', 'vendor/a.py', 'a.rs', 'x.min.js']
  const files = paths.map((path) => ({ path, changeType: 'MODIFIED' }))
  files.push({ path: 'gone.py', changeType: 'DELETED' })
  expect([...familiesFor(files, 'TypeScript')]).toEqual(['ts'])
  expect([...familiesFor(files, 'Rust')]).toEqual(['ts', 'rust'])
})

test('rejects inconsistent evidence, unknown properties and unmatched dates', () => {
  expect(readInsights(insight, range)).toEqual(insight)
  for (const fields of [
    { matched: 99 },
    { projects: 101 },
    { fix: 101 },
    { through: '2025-12-30' },
    { repairWeekdays: [0, 1, 1, 1, 7, 2] },
    { fix: 0, hotfix: 0 },
    { fix: -1, hotfix: 13 },
    { files: { ...current.files, login: 'x' } },
    { files: { ...current.files, python: 65 } },
    { duets: [{ a: 'ts', b: 'rust', hits: 6 }] },
    { duets: [{ a: 'ts', b: 'ts', hits: 3 }] },
    { duets: [...current.duets, ...current.duets] },
    { paths: ['a.ts'] },
    { filesComplete: 1 },
  ])
    expect(() => readInsights({ ...insight, current: { ...current, ...fields } }, range)).toThrow()
  expect(() => readInsights({ ...insight, previous: current }, range)).toThrow()
  expect(() => readInsights({ ...insight, login: 'x' }, range)).toThrow()
  expect(() => readExtras(null)).toThrow()
})
test('compares the same cutoff, including leap day', () => {
  expect(previousRange({ start: '2024-01-01', end: '2024-02-29' })).toEqual({
    start: '2023-01-01',
    end: '2023-02-28',
  })
  expect(previousRange({ start: '2008-01-01', end: '2008-12-31' })).toBeNull()
})

test('new language families count once and ignore generated files and unrelated extensions', () => {
  const files = [
    'src/a.ex',
    'other.exs',
    'site.css',
    'site.min.css',
    'vendor/index.html',
    'main.tf',
    'tags.hcl',
    'run.sh',
    'a.go.old',
    'tool.swift',
    'App.astro',
    'code.ts.map',
  ]
  expect([
    ...familiesFor(
      files.map((path) => ({ path, changeType: 'MODIFIED' })),
      null,
    ),
  ]).toEqual(['ex', 'css', 'tf', 'sh', 'swift', 'astro'])
})
