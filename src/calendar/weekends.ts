export function weekends(days: readonly { date: string; count: number }[]) {
  const active: boolean[] = []
  let both = 0
  for (const [i, sat] of days.entries()) {
    const sun = days[i + 1]
    if (new Date(sat.date).getUTCDay() !== 6 || !sun || new Date(sun.date).getUTCDay() !== 0)
      continue
    active.push(sat.count > 0 || sun.count > 0)
    if (sat.count > 0 && sun.count > 0) both++
  }
  return { active, both }
}
