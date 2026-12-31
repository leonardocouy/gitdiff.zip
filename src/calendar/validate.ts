export type Day = { date: string; count: number; level: number }
export type Range = { start: string; end: string }

export class CalendarError extends Error {}

export function todayUTC() {
  return new Date().toISOString().slice(0, 10)
}

export function yearRange(year: number, today = todayUTC()): Range {
  const currentYear = Number(today.slice(0, 4))
  if (!Number.isInteger(year) || year < 2008 || year > currentYear)
    throw new CalendarError('Select a year from 2008 through ' + currentYear + '.')
  return { start: year + '-01-01', end: year === currentYear ? today : year + '-12-31' }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function invalid(): never {
  throw new CalendarError(
    'Calendar dates or counts don’t match. Run the command again and use the new output.',
  )
}

export function validateCalendar(input: unknown, total: unknown, range: Range): Day[] {
  if (!Array.isArray(input) || !input.length || input.length > 366 || !Number.isSafeInteger(total))
    invalid()
  const start = Date.parse(range.start)
  let sum = 0
  const days = input.map((day, index) => {
    if (!isRecord(day)) invalid()
    const { date, count, level } = day
    const expected = new Date(start + index * 86400000).toISOString().slice(0, 10)
    if (
      date !== expected ||
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < 0 ||
      typeof level !== 'number' ||
      !Number.isInteger(level) ||
      level < 0 ||
      level > 4 ||
      (count === 0) !== (level === 0)
    )
      invalid()
    sum += count
    return { date, count, level }
  })
  if (sum !== total || days.at(-1)?.date !== range.end) invalid()
  return days
}
