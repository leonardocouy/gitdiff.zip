import { yearRange } from './validate'

const query =
  'query($from:DateTime!, $to:DateTime!){viewer{contributionsCollection(from:$from, to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}'
const filter =
  'if .errors then error("GitHub could not export this calendar") else .data.viewer.contributionsCollection.contributionCalendar end'

export function exportArgs(year: number) {
  const range = yearRange(year)
  return [
    'api',
    'graphql',
    '-f',
    'query=' + query,
    '-f',
    'from=' + range.start + 'T00:00:00Z',
    '-f',
    'to=' + range.end + 'T23:59:59Z',
    '--jq',
    filter,
  ]
}

export function exportCommand(year: number) {
  const args = exportArgs(year).map((arg) => (arg.includes(' ') ? "'" + arg + "'" : arg))
  return `(umask 077 && set -C && data=$(gh ${args.join(' ')}) && printf '%s\\n' "$data" > calendar-${year}.json)`
}
