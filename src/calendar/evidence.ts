import { focuses } from './focus'
import { CalendarError, isRecord, type Range } from './validate'

export const names = {
  ts: 'TypeScript',
  python: 'Python',
  js: 'JavaScript',
  go: 'Go',
  rust: 'Rust',
  ex: 'Elixir',
  rb: 'Ruby',
  java: 'Java',
  kt: 'Kotlin',
  swift: 'Swift',
  php: 'PHP',
  dart: 'Dart',
  sh: 'Shell',
  css: 'CSS',
  html: 'HTML',
  sql: 'SQL',
  vue: 'Vue',
  astro: 'Astro',
  svelte: 'Svelte',
  cs: 'C#',
  cpp: 'C++',
  c: 'C',
  lua: 'Lua',
  scala: 'Scala',
  r: 'R',
  pl: 'Perl',
  hs: 'Haskell',
  erl: 'Erlang',
  tf: 'HCL',
  zig: 'Zig',
  clj: 'Clojure',
  fs: 'F#',
  sol: 'Solidity',
  ps: 'PowerShell',
  jl: 'Julia',
  sass: 'Sass',
  scss: 'SCSS',
  ocaml: 'OCaml',
  groovy: 'Groovy',
} as const
export type Family = keyof typeof names
export const families = Object.keys(names) as Family[]
export type Counts = Partial<Record<Family, number>>
export type Prior = Range & { total: number; active: number; work?: Work }
export type Work = { opened: number; issues: number; reviewed: number; reviews?: number }
export type Period = {
  from: string
  through: string
  searchComplete: boolean
  filesComplete: boolean
  matched: number
  excludedAuthors: number
  merged: number
  projects: number
  fix: number
  hotfix: number
  repairWeekdays: number[]
  files: Counts
  duets: { a: Family; b: Family; hits: number }[]
}
export type Insights = { version: 1; current: Period; previous: Period | null }
export type Extras = Record<
  'commits' | 'reviews' | 'opened' | 'issues' | 'restricted' | 'repos',
  number
>

export function previousRange(range: Range): Range | null {
  const year = Number(range.start.slice(0, 4)) - 1
  if (year < 2008) return null
  const day = range.end.slice(5)
  return { start: year + '-01-01', end: year + '-' + (day === '02-29' ? '02-28' : day) }
}

function invalid(): never {
  throw new CalendarError(
    'This calendar has inconsistent activity details. Run the command again and use the new output.',
  )
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function counts<K extends string>(value: unknown, keys: readonly K[]): value is Record<K, number> {
  return (
    isRecord(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => count(value[k]))
  )
}

export function readPrior(
  value: unknown,
  range: Range,
  source: 'cli' | 'details' | 'profile' = 'profile',
): Prior {
  const span = previousRange(range)
  if (
    !span ||
    !isRecord(value) ||
    Object.keys(value).length !== ('work' in value ? 5 : 4) ||
    (source === 'profile' && 'work' in value) ||
    value.start !== span.start ||
    value.end !== span.end ||
    !count(value.total) ||
    !count(value.active) ||
    value.active > value.total ||
    Boolean(value.total) !== Boolean(value.active) ||
    value.active > (Date.parse(span.end) - Date.parse(span.start)) / 86_400_000 + 1
  )
    invalid()
  return {
    ...span,
    active: value.active,
    total: value.total,
    ...('work' in value ? { work: readWork(value.work, source === 'details') } : {}),
  }
}

export function readWork(value: unknown, detailed: boolean): Work {
  if (!detailed && counts(value, ['opened', 'issues', 'reviewed'])) return value
  if (
    detailed &&
    counts(value, ['opened', 'issues', 'reviewed', 'reviews']) &&
    value.reviews >= value.reviewed &&
    Boolean(value.reviewed) === Boolean(value.reviews)
  )
    return value
  return invalid()
}

export function readExtras(value: unknown): Extras {
  if (!counts(value, ['commits', 'reviews', 'opened', 'issues', 'restricted', 'repos'])) invalid()
  return value
}

function consistent(p: Period) {
  const fixes = p.fix + p.hotfix
  return (
    p.projects <= p.merged &&
    fixes <= p.merged &&
    p.repairWeekdays.length === 7 &&
    p.repairWeekdays.reduce((a, b) => a + b, 0) === fixes &&
    p.merged + p.excludedAuthors <= p.matched &&
    (!p.searchComplete || p.merged + p.excludedAuthors === p.matched) &&
    (!p.filesComplete || p.searchComplete) &&
    Object.values(p.files).every((n) => n <= p.merged)
  )
}

function isPair(value: unknown): value is Period['duets'][number] {
  return (
    isRecord(value) &&
    Object.keys(value).length === 3 &&
    count(value.hits) &&
    value.hits > 0 &&
    families.some((a, i) => a === value.a && families.slice(i + 1).some((b) => b === value.b))
  )
}

function isPeriod(p: unknown, range: Range): p is Period {
  return (
    isRecord(p) &&
    Object.keys(p).length === 13 &&
    p.from === range.start &&
    p.through === range.end &&
    typeof p.searchComplete === 'boolean' &&
    typeof p.filesComplete === 'boolean' &&
    [p.matched, p.excludedAuthors, p.merged, p.projects, p.fix, p.hotfix].every(count) &&
    Array.isArray(p.repairWeekdays) &&
    p.repairWeekdays.every(count) &&
    isRecord(p.files) &&
    Object.keys(p.files).length > 0 &&
    Object.entries(p.files).every(([family, n]) => Object.hasOwn(names, family) && count(n)) &&
    Array.isArray(p.duets) &&
    p.duets.every(isPair)
  )
}

function readPeriod(value: unknown, range: Range | null) {
  if (!range || !isPeriod(value, range) || !consistent(value)) invalid()
  const { files, duets, merged } = value
  for (const [i, a] of families.entries()) {
    for (const b of families.slice(i + 1)) {
      const matches = duets.filter((pair) => pair.a === a && pair.b === b)
      const n = matches[0]?.hits ?? 0
      const left = files[a] ?? 0,
        right = files[b] ?? 0
      if (matches.length > 1 || n > Math.min(left, right) || n < left + right - merged) invalid()
    }
  }
  return value
}

export function readInsights(input: unknown, range: Range): Insights {
  if (!isRecord(input) || input.version !== 1 || Object.keys(input).length !== 3) invalid()
  return {
    version: 1,
    current: readPeriod(input.current, range),
    previous: input.previous === null ? null : readPeriod(input.previous, previousRange(range)),
  }
}
type Languages = [string | null, number][]
type Totals = { opened: number; merged: number; issues: number }
type Stack = { commits: number; repos: number; languages: Languages }
export type Scope = {
  rhythm?: true
  comparison?: Prior
  languages?: { current: Stack; previous: Stack | null }
  pulls?: { current: Totals; previous: Totals | null }
  reviews?: { reviewed: number; before: number | null }
  fixes?: Repairs
}

export type Activity = Repairs & {
  languages: Languages
  previous: (Stack & { merged?: number }) | null
}
type Repairs = {
  merged: number
  checked: number
  fix: number
  hotfix: number
  weekdays: number[]
}

function languages(input: unknown): Languages {
  if (!Array.isArray(input) || input.length > 100) invalid()
  const names = new Set<string | null>()
  return input.map((pair: unknown) => {
    if (!Array.isArray(pair) || pair.length !== 2) invalid()
    const [name, n]: unknown[] = pair
    if (name !== null && (typeof name !== 'string' || !name.length || name.length > 100)) invalid()
    if (!count(n) || names.has(name)) invalid()
    names.add(name)
    return [name, n]
  })
}

function readRepairs(value: unknown): Repairs {
  if (!isRecord(value) || Object.keys(value).length !== 5) invalid()
  const { merged, checked, fix, hotfix, weekdays } = value
  if (
    !count(merged) ||
    !count(checked) ||
    !count(fix) ||
    !count(hotfix) ||
    checked > Math.min(100, merged) ||
    fix + hotfix > checked ||
    !Array.isArray(weekdays) ||
    weekdays.length !== 7 ||
    !weekdays.every(count) ||
    weekdays.reduce((a, b) => a + b, 0) !== fix + hotfix
  )
    invalid()
  return { merged, checked, fix, hotfix, weekdays }
}

function readStack(value: unknown): Stack {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    !count(value.commits) ||
    !count(value.repos)
  )
    invalid()
  return { commits: value.commits, repos: value.repos, languages: languages(value.languages) }
}

export function readScope(value: unknown, range: Range): Scope {
  if (
    !isRecord(value) ||
    !Object.keys(value).length ||
    Object.keys(value).some((key) => !focuses.some((f) => f === key))
  )
    invalid()
  const result: Scope = {}
  if ('rhythm' in value) {
    if (value.rhythm !== true) invalid()
    result.rhythm = true
  }
  if ('comparison' in value) result.comparison = readPrior(value.comparison, range)
  if ('fixes' in value) result.fixes = readRepairs(value.fixes)
  if ('reviews' in value) {
    const r = value.reviews
    if (!isRecord(r) || Object.keys(r).length !== 2 || !count(r.reviewed)) invalid()
    const before = r.before
    if (before !== null && !count(before)) invalid()
    if (Boolean(result.comparison) !== (before !== null)) invalid()
    result.reviews = { reviewed: r.reviewed, before }
  }
  for (const key of ['languages', 'pulls'] as const) {
    if (!(key in value)) continue
    const period = value[key]
    if (!isRecord(period) || Object.keys(period).length !== 2) invalid()
    const { current, previous } = period
    if (Boolean(result.comparison) !== (previous !== null)) invalid()
    if (key === 'languages') {
      result.languages = {
        current: readStack(current),
        previous: previous === null ? null : readStack(previous),
      }
    } else {
      const keys = ['opened', 'merged', 'issues'] as const
      if (!counts(current, keys) || (previous !== null && !counts(previous, keys))) invalid()
      if (result.fixes && result.fixes.merged !== current.merged) invalid()
      result.pulls = { current, previous }
    }
  }
  return result
}

export function readActivity(value: unknown): Activity {
  if (!isRecord(value)) invalid()
  const { previous, languages: groups, ...sample } = value
  let comparison: Activity['previous'] = null
  if (previous !== null) {
    if (
      !isRecord(previous) ||
      Object.keys(previous).length !== ('merged' in previous ? 4 : 3) ||
      ('merged' in previous && !count(previous.merged))
    )
      invalid()
    const { commits, repos } = previous
    if (!count(commits) || !count(repos)) invalid()
    comparison = {
      commits,
      repos,
      languages: languages(previous.languages),
      ...(count(previous.merged) ? { merged: previous.merged } : {}),
    }
  }
  return { ...readRepairs(sample), languages: languages(groups), previous: comparison }
}
