import { expect, test } from 'bun:test'
import { weekends } from '../../src/calendar/weekends'

test('uses only complete UTC pairs and counts days once', () => {
  const days = Array.from({ length: 21 }, (_, i) => {
    const count = [0, 6, 7, 14, 20].includes(i) ? 8 : 0
    return { date: new Date(Date.UTC(2025, 0, 5 + i)).toISOString().slice(0, 10), count }
  })
  expect(weekends(days)).toEqual({ active: [true, true], both: 1 })
  expect(weekends(days.slice(0, 7))).toEqual({ active: [], both: 0 })
})
