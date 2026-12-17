import type { Day } from '../../src/calendar/validate'
export function fixture(year: number, counts: number[]): Day[] {
  return counts.map((count, index) => ({
    date: new Date(Date.UTC(year, 0, index + 1)).toISOString().slice(0, 10),
    count,
    level: count === 0 ? 0 : Math.min(Math.ceil(count / 5), 4),
  }))
}
