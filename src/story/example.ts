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
