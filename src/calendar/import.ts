import { isRecord, validateCalendar, yearRange } from './validate'

const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']

export async function importCalendar(file: File, year: number, today?: string) {
  if (file.size > 256 * 1024) throw new Error('Choose a calendar file up to 256 KiB.')
  const range = yearRange(year, today)
  const text = await file.text()
  let calendar: unknown
  try {
    calendar = JSON.parse(text)
  } catch {
    throw new Error('Choose a valid GitHub calendar JSON file.')
  }
  if (!isRecord(calendar) || 'errors' in calendar || !Array.isArray(calendar.weeks))
    throw new Error('This file does not contain a GitHub calendar. Run the export command again.')
  const days = calendar.weeks.flatMap((week: unknown) => {
    if (!isRecord(week) || !Array.isArray(week.contributionDays) || !week.contributionDays.length)
      throw new Error('A week is missing dates. Export your calendar again.')
    return week.contributionDays.map((day: unknown) => {
      if (!isRecord(day) || typeof day.contributionLevel !== 'string')
        throw new Error('Invalid calendar day.')
      return {
        date: day.date,
        count: day.contributionCount,
        level: levels.indexOf(day.contributionLevel),
      }
    })
  })
  if (days[0]?.date !== range.start || days.at(-1)?.date !== range.end)
    throw new Error('Choose a complete calendar for ' + range.start + ' through ' + range.end + '.')
  return validateCalendar(days, calendar.totalContributions, range)
}
