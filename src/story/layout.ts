import type { Story } from './compose'
import { height, width } from './timeline'

type Position = { x: number; y: number; size: number }
export function arrange(story: Story) {
  const { days, run } = story
  const offset = run[0]!.weekday
  const columns = Math.ceil((run.length + offset) / 7)
  const pitch = Math.min(70, 850 / columns)
  const runPoints = run.map((_, i) => {
    const slot = i + offset
    return {
      x: width / 2 + (Math.floor(slot / 7) - (columns - 1) / 2) * pitch,
      y: 1085 + ((slot % 7) - 3) * pitch,
      size: (57 * pitch) / 70,
    }
  })
  const byDate = new Map<number, Position>()
  for (const [i, day] of run.entries()) byDate.set(day.index, runPoints[i]!)
  const skylineColumns = Math.min(27, days.length)
  const rows = Math.ceil(days.length / skylineColumns)
  // Keep the approved full-bleed city for busy calendars. Give sparse ones a margin on every side.
  const span = (skylineColumns + rows - 2) * 40 + 70
  const zoom = story.summary.active * 2 < days.length ? Math.min(1, (width - 112) / span) : 1
  const unit = Math.max(
    28,
    Math.min(90, 12 * Math.sqrt(story.summary.total / story.summary.active)),
  )
  const skyline = days
    .map((day) => {
      const column = (day.index % skylineColumns) - (skylineColumns - 1) / 2
      const row = Math.floor(day.index / skylineColumns) - (rows - 1) / 2
      const x = width / 2 + 40 * zoom * (column - row)
      const y = height - 460 + 20 * zoom * (column + row)
      return {
        day,
        x,
        y,
        from: byDate.get(day.index),
        rise: Math.min(y - 938, 7 + day.level * unit),
      }
    })
    .sort((a, b) => a.y - b.y)
  return { skyline, halfWidth: 35 * zoom }
}
