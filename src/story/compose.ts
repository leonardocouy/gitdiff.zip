import type { Day } from '../calendar/validate'
import { todayUTC } from '../calendar/validate'
import { summarize } from '../calendar/summarize'

const dateLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
export function shortDate(date: string) {
  return dateLabel.format(new Date(date))
}
export const countLabel = (count: number, noun: string) =>
  count.toLocaleString('en-US') + ' ' + noun + (count === 1 ? '' : 's')

function placeDays(days: Day[]) {
  const firstWeekday = new Date(days[0]!.date).getUTCDay()
  const weeks = Math.ceil((days.length + firstWeekday) / 7)
  const columns = Math.max(1, Math.ceil(weeks / 3))
  const bands = Math.ceil(weeks / columns)
  const step = Math.min(82, 700 / columns, 792 / (bands * 7 + (bands - 1) * 0.5))
  const startY = 1206 - (((bands - 1) * 7.5 + 6) * step) / 2
  return days.map((day, index) => {
    const weekday = (firstWeekday + index) % 7
    const week = Math.floor((index + firstWeekday) / 7)
    const band = Math.floor(week / columns)
    return {
      ...day,
      index,
      weekday,
      week,
      band,
      x: 540 + ((week % columns) - (columns - 1) / 2) * step,
      y: startY + (band * 7.5 + weekday) * step,
      size: step * 0.8056,
    }
  })
}
type Cell = ReturnType<typeof placeDays>[number]
export type Highlight = { title: string; cells: Cell[] }

function highlights(days: Cell[], facts: ReturnType<typeof summarize>): Highlight[] {
  const active = days.filter((day) => day.count > 0)
  if (active.length === 1) {
    const only = active[0]!
    return [
      { title: shortDate(only.date), cells: active },
      { title: countLabel(only.count, 'contribution'), cells: [] },
    ]
  }
  if (facts.saturdays + facts.sundays === 0) {
    const month = active.filter((day) => new Date(day.date).getUTCMonth() === facts.peakMonth)
    return [
      { title: monthLabel.format(new Date(month[0]!.date)), cells: month },
      { title: countLabel(month.length, 'active day'), cells: [] },
    ]
  }
  return [
    {
      title: countLabel(facts.saturdays, 'Saturday'),
      cells: active.filter((day) => day.weekday === 6),
    },
    {
      title: countLabel(facts.sundays, 'Sunday'),
      cells: active.filter((day) => day.weekday === 0),
    },
  ].filter((group) => group.cells.length > 0)
}

export function compose(input: Day[], today = todayUTC()) {
  const summary = summarize(input)
  if (!summary.active)
    throw new Error('No activity visible for this year. Change the year or import your calendar.')
  const days = placeDays(input)
  const first = days[0]!
  const last = days.at(-1)!
  const year = first.date.slice(0, 4)
  const ongoing = last.date === today && summary.currentRun >= 2
  const focus: 'first' | 'busiest' | 'streak' =
    summary.active === 1 ? 'first' : summary.longestRun === 1 ? 'busiest' : 'streak'
  const start =
    focus !== 'streak'
      ? summary.busiest
      : ongoing
        ? days.length - summary.currentRun
        : summary.longestStart
  const length = ongoing ? summary.currentRun : summary.longestRun
  const run = days.slice(start, start + length)
  const groups = highlights(days, summary)
  const dateRange = shortDate(first.date) + ' – ' + shortDate(last.date)
  const runRange =
    length > 1
      ? shortDate(run[0]!.date) + ' – ' + shortDate(run.at(-1)!.date)
      : shortDate(run[0]!.date)
  const selected = days.reduce((best, day) => (day.level > best.level ? day : best))
  return {
    year,
    dateRange,
    summary,
    days,
    run,
    runRange,
    selected,
    ongoing,
    focus,
    highlights: groups,
    daysLabel: countLabel(summary.active, 'day'),
    period: year === today.slice(0, 4) && last.date === today ? 'this year' : 'in ' + year,
    highlightLabel:
      focus === 'first'
        ? 'My first contribution day'
        : summary.saturdays + summary.sundays === 0
          ? 'My busiest month'
          : 'That includes',
  }
}
export type Story = ReturnType<typeof compose>
