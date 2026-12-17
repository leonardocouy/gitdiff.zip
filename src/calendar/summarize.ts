import type { Day } from './validate'

export function summarize(days: Day[]) {
  let total = 0,
    active = 0,
    saturdays = 0,
    sundays = 0,
    currentRun = 0,
    longestRun = 0,
    longestStart = 0
  let busiest = 0
  const months = Array<number>(12).fill(0)
  for (const [index, day] of days.entries()) {
    if (day.count === 0) {
      currentRun = 0
      continue
    }
    active++
    total += day.count
    const date = new Date(day.date)
    if (date.getUTCDay() === 6) saturdays++
    if (date.getUTCDay() === 0) sundays++
    const month = date.getUTCMonth()
    months[month] = months[month]! + 1
    if (day.count > days[busiest]!.count) busiest = index
    currentRun++
    if (currentRun > longestRun) {
      longestRun = currentRun
      longestStart = index - currentRun + 1
    }
  }
  return {
    active,
    total,
    saturdays,
    sundays,
    currentRun,
    longestRun,
    longestStart,
    busiest,
    peakMonth: months.indexOf(Math.max(...months)),
  }
}
