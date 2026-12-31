import type { Period } from '../../src/calendar/evidence'
export const syntheticPeriod: Period = {
  from: '2025-01-01',
  through: '2025-12-31',
  searchComplete: true,
  filesComplete: true,
  matched: 100,
  excludedAuthors: 0,
  merged: 100,
  projects: 4,
  fix: 12,
  hotfix: 0,
  repairWeekdays: [0, 1, 1, 1, 7, 2, 0],
  files: { ts: 51, python: 48, js: 1, go: 0, rust: 5 },
  duets: [{ a: 'ts', b: 'rust', hits: 5 }],
}
export const syntheticPrevious: Period = {
  ...syntheticPeriod,
  from: '2024-01-01',
  through: '2024-12-31',
  files: { ts: 30, python: 4, js: 1, go: 0, rust: 0 },
  duets: [],
}
