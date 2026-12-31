import { readPrior, readInsights, readExtras, readActivity, readWork, readScope } from './evidence'
import { CalendarError, isRecord, todayUTC, validateCalendar, yearRange } from './validate'

const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']

export class CalendarYearError extends CalendarError {
  readonly year: number

  constructor(year: number) {
    super('This calendar is for ' + year + '.')
    this.year = year
  }
}

export async function importCalendar(file: File, year: number, today = todayUTC()) {
  if (file.size > 256 * 1024)
    throw new CalendarError('This calendar is too large. Use a JSON file up to 256 KiB.')
  const range = yearRange(year, today)
  function readDays(days: { date: unknown }[], total: unknown) {
    const first = days[0]?.date
    if (first !== range.start || days.at(-1)?.date !== range.end) {
      const other =
        typeof first === 'string' && /^\d{4}-01-01$/.test(first) ? Number(first.slice(0, 4)) : 0
      if (other !== year && other >= 2008 && other <= Number(today.slice(0, 4)))
        throw new CalendarYearError(other)
      throw new CalendarError(
        'The calendar must cover ' +
          range.start +
          ' through ' +
          range.end +
          '. Run the command again and use the new output.',
      )
    }
    return validateCalendar(days, total, range)
  }
  const text = await file.text()
  let calendar: unknown
  try {
    calendar = JSON.parse(text)
  } catch {
    if (text.startsWith('gh api graphql'))
      throw new CalendarError(
        'That’s the command. Run it in your terminal, then paste the JSON it prints.',
      )
    throw new CalendarError(
      'We couldn’t read the JSON. Paste the full output or choose the saved JSON file.',
    )
  }
  if (isRecord(calendar) && Array.isArray(calendar.days) && 'totalContributions' in calendar) {
    const { days, totalContributions, extras, activity } = calendar
    const rows = days.map((row: unknown) => {
      if (!Array.isArray(row) || row.length !== 3)
        throw new CalendarError(
          'A calendar day is incomplete. Run the command again and use the new output.',
        )
      return {
        date: row[0],
        count: row[1],
        level: levels.findIndex((l) => l.slice(0, 2) === row[2]),
      }
    })
    const daysChecked = readDays(rows, totalContributions)
    if ('scope' in calendar && Object.keys(calendar).length === 3)
      return { days: daysChecked, scope: readScope(calendar.scope, range) }
    if (
      Object.keys(calendar).some(
        (k) => !['days', 'totalContributions', 'extras', 'activity', 'work', 'prior'].includes(k),
      )
    )
      throw new CalendarError(
        'The calendar has unexpected fields. Copy and run the latest command.',
      )
    const totals = readExtras(extras)
    if (totals.restricted > Number(totalContributions))
      throw new CalendarError(
        'Private contributions exceed the total. Run the command again and use the new output.',
      )
    return {
      days: daysChecked,
      prior: 'prior' in calendar ? readPrior(calendar.prior, range, 'cli') : undefined,
      extras: totals,
      activity: readActivity(activity),
      work: 'work' in calendar ? readWork(calendar.work, false) : undefined,
      insights: undefined,
    }
  }
  if (
    !isRecord(calendar) ||
    Object.keys(calendar).some(
      (key) =>
        !['weeks', 'totalContributions', 'extras', 'insights', 'work', 'prior'].includes(key),
    ) ||
    !Array.isArray(calendar.weeks)
  )
    throw new CalendarError(
      'We couldn’t find a GitHub calendar. Run the command again and paste the full output.',
    )
  const days = calendar.weeks.flatMap((week: unknown) => {
    if (
      !isRecord(week) ||
      Object.keys(week).length !== 1 ||
      !Array.isArray(week.contributionDays) ||
      !week.contributionDays.length
    )
      throw new CalendarError(
        'A week is missing dates. Run the command again and use the new output.',
      )
    return week.contributionDays.map((day: unknown) => {
      if (
        !isRecord(day) ||
        Object.keys(day).length !== 3 ||
        typeof day.contributionLevel !== 'string'
      )
        throw new CalendarError(
          'A calendar day is incomplete. Run the command again and use the new output.',
        )
      return {
        date: day.date,
        count: day.contributionCount,
        level: levels.indexOf(day.contributionLevel),
      }
    })
  })
  return {
    days: readDays(days, calendar.totalContributions),
    activity: undefined,
    prior: 'prior' in calendar ? readPrior(calendar.prior, range, 'details') : undefined,
    work: 'work' in calendar ? readWork(calendar.work, true) : undefined,
    extras: 'extras' in calendar ? readExtras(calendar.extras) : undefined,
    insights: 'insights' in calendar ? readInsights(calendar.insights, range) : undefined,
  }
}
