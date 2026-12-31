import { exportCalendar } from './gh/main'

const args = process.argv.slice(2)
await exportCalendar(
  args.filter((arg) => arg !== '--details'),
  args.includes('--details'),
)
