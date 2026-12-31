import type { Insights } from '../calendar/evidence'
import { defaultSong } from './songs'
import { compose } from './compose'
import { prepareFilm, finishFilm } from './film'
import type { Day } from '../calendar/validate'

// A reproducible illustration whose calendar contains no account data.
export function exampleDays(): Day[] {
  return Array.from({ length: 365 }, (_, index) => {
    const date = new Date(Date.UTC(2025, 0, index + 1))
    const weekend = [0, 6].includes(date.getUTCDay())
    const seed = (index * 83 + index * index * 17 + 91) % 311
    const active = index >= 298 || (index !== 297 && seed > (weekend ? 150 : 33))
    const scale = 1 + Math.floor(index / 91)
    const count = active ? 1 + Math.floor((seed % 21) * scale) : 0
    return {
      date: date.toISOString().slice(0, 10),
      count,
      level: count ? Math.min(4, Math.ceil(count / 19)) : 0,
    }
  })
}

export const exampleInsights: Insights = {
  version: 1,
  current: {
    from: '2025-01-01',
    through: '2025-12-31',
    searchComplete: true,
    filesComplete: true,
    matched: 348,
    excludedAuthors: 0,
    merged: 348,
    projects: 24,
    fix: 79,
    hotfix: 4,
    repairWeekdays: [3, 9, 12, 21, 18, 14, 6],
    files: { ts: 134, python: 48, js: 16, go: 2, rust: 5 },
    duets: [{ a: 'ts', b: 'python', hits: 11 }],
  },
  previous: {
    from: '2024-01-01',
    through: '2024-12-31',
    searchComplete: true,
    filesComplete: true,
    matched: 172,
    excludedAuthors: 0,
    merged: 172,
    projects: 12,
    fix: 18,
    hotfix: 1,
    repairWeekdays: [1, 2, 5, 0, 8, 3, 0],
    files: { ts: 82, python: 4, js: 12, go: 1, rust: 0 },
    duets: [],
  },
}

export function exampleFilm() {
  return finishFilm(
    prepareFilm(compose(exampleDays()), {
      insights: exampleInsights,
      work: { opened: 413, issues: 58, reviewed: 246, reviews: 316 },
      prior: {
        start: '2024-01-01',
        end: '2024-12-31',
        active: 196,
        total: 3062,
        work: { opened: 186, issues: 19, reviewed: 113, reviews: 155 },
      },
    }),
    {
      title: 'Side Quest Specialist',
      favorite: 'languages',
      surprise: 'breakout',
      song: defaultSong.id,
      tone: 'playful',
    },
  )
}
