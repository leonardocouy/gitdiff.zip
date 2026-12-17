import { writeFileSync } from 'node:fs'
import { exportArgs } from '../src/calendar/command'
import { importCalendar } from '../src/calendar/import'

const year = Number(process.argv[2] ?? new Date().getUTCFullYear())
const name = 'calendar-' + year + '.json'
const result = Bun.spawnSync(['gh', ...exportArgs(year)], { stderr: 'inherit' })
if (!result.success) throw new Error('GitHub export failed. Check gh auth status.')
await importCalendar(new File([result.stdout.toString()], name), year)
writeFileSync(name, result.stdout, { flag: 'wx', mode: 0o600 })
console.log('Saved ' + name + '. Choose Import my calendar and select this file.')
