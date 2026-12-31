import { writeFileSync, existsSync } from 'node:fs'
import { exportArgs } from '../../src/calendar/command'
import { previousRange } from '../../src/calendar/evidence'
import { importCalendar } from '../../src/calendar/import'
import { isRecord, todayUTC, yearRange, type Range } from '../../src/calendar/validate'
import { scan } from './collect'
import { collectWork } from './work'
import { gh, githubReader } from './queries'

export async function exportCalendar(args: string[], detailed: boolean) {
  const today = todayUTC()
  if (args.length > 1 || (args[0] && !/^\d{4}$/.test(args[0])))
    throw new Error('Enter a 4-digit year, such as 2026.')
  const year = Number(args[0] ?? today.slice(0, 4))
  const range = yearRange(year, today)
  const name = 'calendar-' + year
  const basic = name + '.json',
    full = name + '-stories.json'
  if (existsSync(basic) || (detailed && existsSync(full)))
    throw new Error('A calendar file already exists. Run the command in a different folder.')
  async function save(file: string, values: unknown) {
    const json = JSON.stringify(values)
    await importCalendar(new File([json], file), year, today)
    writeFileSync(file, json + '\n', { flag: 'wx', mode: 0o600 })
    console.log(
      'Saved ' +
        file +
        (file === basic && detailed
          ? '. You can use it if the scan stops.'
          : '. At gitdiff.zip, open it with “Choose file” under GitHub CLI.'),
    )
  }
  const calendar = await gh(exportArgs(year, today))
  if (!isRecord(calendar))
    throw new Error('GitHub didn’t return a calendar. Check your connection and try again.')
  await save(basic, calendar)
  if (!detailed) return
  const reader = githubReader()
  async function collect(period: Range) {
    console.log('Checking merged changes from ' + period.start + ' through ' + period.end + '…')
    const result = await scan(period, reader)
    if (!result.searchComplete)
      throw new Error('GitHub returned a partial search. Use ' + basic + ' or try again later.')
    console.log(
      'Verified ' +
        result.merged +
        (result.merged === 1 ? ' merged change.' : ' merged changes.') +
        (result.excludedAuthors ? ' Skipped ' + result.excludedAuthors + ' by other authors.' : ''),
    )
    if (!result.filesComplete)
      console.log('GitHub omitted some files. The video won’t compare languages for this period.')
    return result
  }
  const prior = previousRange(range)
  const current = await collect(range)
  const previous = prior ? await collect(prior) : null
  console.log('Checking pull requests, issues and submitted reviews…')
  const work = await collectWork(range)
  if (prior && isRecord(calendar.prior)) calendar.prior.work = await collectWork(prior)
  await save(full, { ...calendar, work, insights: { version: 1, current, previous } })
}

if (import.meta.main) {
  try {
    if (!Bun.which(process.env.GH_PATH || 'gh'))
      throw new Error('Install GitHub CLI and sign in with gh auth login.')
    await exportCalendar(process.argv.slice(2), true)
  } catch (error) {
    console.error(
      error instanceof Error
        ? error.message
        : 'The GitHub export stopped. Check gh auth status and try again.',
    )
    process.exitCode = 1
  }
}
