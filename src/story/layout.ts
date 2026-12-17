import type { Story } from './compose'
import { height, width } from './timeline'

type Position = { x: number; y: number; size: number }
export function arrange(story: Story) {
  const { days, highlights, run } = story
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
  const groups = new Map<number, { position: Position; order: number; first: boolean }>()
  for (const [groupIndex, group] of highlights.entries()) {
    const columns = Math.ceil(group.cells.length / 2)
    const pitch = Math.min(45, 850 / columns)
    for (const [i, day] of group.cells.entries()) {
      const row = Math.floor(i / columns)
      const rowLength = row === 0 ? columns : group.cells.length - columns
      const first = groupIndex === 0
      const baseline = highlights.length === 1 ? 985 : first ? 815 : 1240
      const position = {
        x: 540 + ((i % columns) - (rowLength - 1) / 2) * pitch,
        y: baseline + row * pitch,
        size: (pitch * 37) / 45,
      }
      groups.set(day.index, { position, order: groups.size, first })
    }
  }
  const skyline = days
    .map((day) => {
      const rows = Math.ceil(days.length / 27)
      const column = (day.index % 27) - (Math.min(days.length, 27) - 1) / 2
      const row = Math.floor(day.index / 27) - (rows - 1) / 2
      const x = width / 2 + 40 * (column - row)
      const y = height - 460 + 20 * (column + row)
      return {
        day,
        x,
        y,
        from: byDate.get(day.index),
        rise: Math.min(y - 938, 7 + Math.sqrt(day.count) * 18),
      }
    })
    .sort((a, b) => a.y - b.y)
  return { groups, runPoints, skyline }
}
