import {
  families,
  names,
  type Work,
  type Scope,
  type Prior,
  type Family,
  type Activity,
  type Extras,
  type Insights,
} from '../calendar/evidence'
import type { weekends } from '../calendar/weekends'
import { countLabel, type Story } from './compose'
import type { Count, Favorite, Surprise } from './director'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
export const format = (n: number) => n.toLocaleString('en-US')
type Pairs = ReturnType<typeof weekends>
export type Slide = readonly [number | string, string, string?]
export type Facts = {
  scope?: Scope
  prior?: Prior
  work?: Work
  activity?: Activity
  extras?: Extras
  insights?: Insights
}
export type Rank = { name: string; count: number; family?: Family }
export type Feature = {
  kind: Favorite
  stats: Count
  slide: Slide
  evidence: string
  ranks?: Rank[]
  weekends?: readonly boolean[]
}
export type Metric = { label: string; count: number; before?: number }

export type Angle = (
  | { kind: Exclude<Surprise, 'leader' | 'pulls' | 'comparison'> }
  | { kind: 'leader'; feature: Feature }
  | { kind: 'pulls' | 'comparison'; rows: Metric[]; year: string }
) & {
  stats: Count
  hook: Slide
  reveal: Slide
  evidence: string
  marks: {
    before: number
    after: number
    first?: Family
    second?: Family
    bins?: readonly number[]
    fixes?: { fix: number; hotfix: number; peak?: string }
    previousReviews?: string
  }
}

export type EditedStory = Story & { edit: Pick<Angle, 'kind' | 'marks'> }
function winner<T>(entries: readonly T[], value: (entry: T) => number) {
  const max = Math.max(...entries.map(value))
  const top = entries.filter((entry) => value(entry) === max)
  return top.length === 1 ? top[0] : undefined
}

function covered(
  { commits, repos }: Pick<Extras, 'commits' | 'repos'>,
  groups: Activity['languages'],
) {
  return repos <= 100 && commits > 0 && groups.reduce((sum, [, n]) => sum + n, 0) === commits
}

function stack({ scope, extras, activity }: Facts) {
  if (scope?.languages) return scope.languages
  if (extras && activity)
    return { current: { ...extras, languages: activity.languages }, previous: activity.previous }
}
export function favorites(story: Story, facts: Facts, { active, both }: Pairs): Feature[] {
  const { extras, insights } = facts
  const grouped = stack(facts)
  const dates = story.days.filter((d) => new Date(d.date).getUTCMonth() === story.summary.peakMonth)
  const count = dates.filter((d) => d.count > 0).length
  const month = monthLabel.format(new Date(dates[0]!.date))
  const options: Feature[] = [
    {
      kind: 'month',
      stats: { count, of: dates.length },
      slide:
        dates.length === 1
          ? [month, '1 active day.']
          : [month, 'I was active on', count + ' of ' + dates.length + ' days.'],
      evidence: month + ' had ' + countLabel(count, 'active day') + '. No other month had more.',
    },
  ]
  const touched = active.filter(Boolean).length
  if (active.length >= 4 && touched >= 3 && touched > both) {
    options.push({
      kind: 'weekendActivity',
      stats: { count: touched, of: active.length },
      slide: ['I was active on', touched + ' of ' + active.length, 'weekends.'],
      evidence: `I contributed on ${touched} of ${active.length} complete weekends, on Saturday, Sunday or both.`,
      weekends: active,
    })
  }
  const current = insights?.current
  const projects = current?.searchComplete ? current.projects : extras?.repos
  const changes = current?.searchComplete ? current.merged : extras?.commits
  if (projects && changes && projects >= 10 && changes >= 20 && changes >= projects)
    options.push({
      kind: 'projects',
      stats: { count: projects, of: changes },
      slide: [projects, 'projects with', 'my contributions.'],
      evidence:
        format(changes) +
        (current?.searchComplete ? ' merged changes' : ' visible commits') +
        ' across ' +
        format(projects) +
        ' projects. Each repository counts once.',
    })
  const files = current?.filesComplete
  const ranks: Rank[] = []
  let of = 0
  if (files) {
    of = current.merged
    for (const family of families)
      if (current.files[family])
        ranks.push({ name: names[family], family, count: current.files[family] })
  } else if (grouped && covered(grouped.current, grouped.current.languages)) {
    of = grouped.current.commits
    for (const [name, n] of grouped.current.languages) {
      if (!n) continue
      ranks.push({ name: name ?? '', count: n, family: families.find((f) => names[f] === name) })
    }
  }
  const ranked = ranks
    .filter((r) => r.name && r.name.length <= 22 && !/[^a-zA-Z0-9 .+#-]/.test(r.name))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))
  const top = ranked[0]
  if (top && top.count >= 2 && top.count !== ranked[1]?.count) {
    const shown = ranked.slice(0, 5)
    options.push({
      kind: 'languages',
      stats: { count: top.count, of },
      slide: [
        shown.length === 1 ? 'My top' : 'My top ' + shown.length,
        (files ? '' : 'project ') + (shown.length === 1 ? 'language across' : 'languages across'),
        countLabel(of, files ? 'code change' : 'visible commit') + '.',
      ],
      evidence: files
        ? 'Each merged change counts once for every supported language it adds or modifies.'
        : 'We group visible commits by each project’s current primary language. We skip projects without a named language.',
      ranks: shown,
    })
  }
  return options
}

function weekendAngle({ active, both }: Pairs): Angle | null {
  if (active.length < 4 || both < 2) return null
  const touched = active.filter(Boolean).length
  return {
    kind: 'weekend',
    stats: { count: both, of: active.length },
    hook: ['Free this', 'weekend?'],
    reveal: [both + ' of ' + active.length, 'weekends with activity', 'on both days.'],
    evidence: `Across ${active.length} complete weekends, I contributed on both days ${both} times.`,
    marks: { before: touched, after: both },
  }
}

function repairs(
  { fix, hotfix }: Pick<Activity, 'fix' | 'hotfix'>,
  bins: number[],
  of: number,
  pool: number,
): Angle | null {
  const count = fix + hotfix
  if (!count) return null
  const peak = Math.max(...bins)
  const day =
    count >= 10 && bins.filter((n) => n === peak).length === 1
      ? weekdays[bins.indexOf(peak)]
      : undefined
  const sampled = pool > of
  const peakLine = day ? format(peak) + ' on ' + day + 's' : undefined
  return {
    kind: 'repair',
    stats: { count, of, ...(day ? { peak } : {}), ...(sampled ? { pool } : {}) },
    hook: ['Who’s on', 'bug patrol?'],
    reveal: [
      'Bug patrol.',
      of === 1
        ? sampled
          ? 'The sampled change'
          : 'My merged change'
        : format(count) + ' of ' + countLabel(of, sampled ? 'sampled change' : 'merged change'),
      count === 1 ? 'was marked as a fix.' : 'were marked as fixes.',
    ],
    evidence: `We checked ${countLabel(of, 'title')}. ${format(fix)} had a fix marker and ${format(hotfix)} had a hotfix marker.${day ? ' ' + format(peak) + ' landed on ' + day + 's (UTC).' : ''} Titles can’t tell us who caused a bug or how many bugs a change fixed.`,
    marks: { before: count, after: peak, bins, fixes: { fix, hotfix, peak: peakLine } },
  }
}

function compare(
  now: Map<string, number>,
  prior: Map<string, number>,
  of: number,
  priorOf: number,
  files: boolean,
  year: string,
): Angle[] {
  const before = (f: Family) => prior.get(names[f]) ?? 0
  const after = (f: Family) => now.get(names[f]) ?? 0
  const gain = (f: Family) => after(f) - before(f)
  const guest = winner(
    families.filter((f) => (!files || prior.has(names[f])) && !before(f) && after(f) >= 3),
    after,
  )
  const up = winner(
    families.filter(
      (f) =>
        before(f) >= 3 &&
        gain(f) >= 10 &&
        after(f) >= before(f) * 2 &&
        after(f) / of > before(f) / priorOf,
    ),
    gain,
  )
  const result: Angle[] = []
  for (const family of [up, guest]) {
    if (!family) continue
    const name = names[family],
      count = after(family),
      start = before(family)
    const unit = files ? name + ' files' : name + ' projects'
    const label = files ? 'merged changes' : 'commits'
    result.push({
      kind: start ? 'breakout' : 'guest',
      stats: { count, of, before: start, priorOf },
      hook: start ? ['Which language', 'took off?'] : ['What joined', 'my toolkit?'],
      reveal:
        start && count % start === 0
          ? [
              format(count / start) + '×',
              files ? 'as many ' + name + ' changes.' : 'as many commits in ' + name + ' projects.',
              format(start) +
                ' in ' +
                (Number(year) - 1) +
                ' → ' +
                format(count) +
                ' in ' +
                year +
                '.',
            ]
          : [
              files ? name + ' files.' : name + ' projects.',
              format(count) + (files ? ' changes in ' : ' visible commits in ') + year + '.',
              'Up from ' + format(start) + ' in ' + (Number(year) - 1) + '.',
            ],
      evidence:
        `${unit} accounted for ${format(start)} of ${format(priorOf)} ${label} in ${Number(year) - 1} and ${format(count)} of ${format(of)} in ${year}.` +
        (files ? '' : ' Each project uses its current primary language.') +
        (start ? '' : ' I may have used this language in earlier years.'),
      marks: { before: start, after: count, first: family, second: family },
    })
  }
  return result
}

export function surprises(story: Story, facts: Facts, pairs: Pairs): Angle[] {
  const { activity, extras, insights, work, prior, scope } = facts
  const result: Angle[] = []
  const { focus, run, runRange, ongoing, summary } = story
  const day = run[0]!
  if (focus === 'streak') {
    result.push({
      kind: 'streak',
      stats: { count: run.length, of: story.days.length },
      hook: ongoing ? ['How long is', 'my current streak?'] : ['How long did', 'my streak last?'],
      reveal: [run.length, ongoing ? 'days in a row so far.' : 'days in a row.', runRange + '.'],
      evidence: (ongoing ? 'Current streak' : 'Longest streak') + ' · ' + runRange + ' (UTC).',
      marks: { before: 0, after: run.length },
    })
  } else {
    result.push({
      kind: focus,
      stats: { count: day.count, of: summary.total },
      hook: focus === 'first' ? ['Where did', 'I start?'] : ['My busiest', 'day on GitHub?'],
      reveal: [runRange, countLabel(day.count, 'contribution'), 'in one day.'],
      evidence:
        runRange + ' had ' + countLabel(day.count, 'contribution') + '. No other day had more.',
      marks: { before: 0, after: day.count },
    })
  }
  const weekend = weekendAngle(pairs)
  if (weekend) result.push(weekend)
  const current = insights?.current,
    previous = insights?.previous
  if (current?.searchComplete) {
    const { merged, files } = current
    const fix = repairs(current, current.repairWeekdays, merged, merged)
    if (fix) result.push(fix)
    if (current.filesComplete) {
      if (previous?.filesComplete && previous.merged && merged) {
        const map = (values: typeof files) =>
          new Map(
            families.filter((f) => values[f] !== undefined).map((f) => [names[f], values[f]!]),
          )
        result.push(
          ...compare(map(files), map(previous.files), merged, previous.merged, true, story.year),
        )
      }
      const pair = winner(current.duets, (p) => p.hits)
      if (
        pair &&
        pair.hits >= 10 &&
        (files[pair.a] ?? 0) - pair.hits >= 3 &&
        (files[pair.b] ?? 0) - pair.hits >= 3
      ) {
        const { a, b, hits } = pair
        result.push({
          kind: 'duet',
          stats: { count: hits, of: merged },
          hook: ['Which languages', 'paired up?'],
          reveal: [hits, 'changes touched both', names[a] + ' and ' + names[b] + '.'],
          evidence: `${format(hits)} of ${format(merged)} merged changes included both ${names[a]} and ${names[b]} files.`,
          marks: { before: files[a]!, after: hits, first: a, second: b },
        })
      }
    }
  } else {
    const grouped = stack(facts)
    if (grouped?.previous) {
      const { current, previous } = grouped
      if (covered(current, current.languages) && covered(previous, previous.languages)) {
        const map = (pairs: Activity['languages']) =>
          new Map(pairs.map(([name, n]) => [name ?? '', n]))
        result.push(
          ...compare(
            map(current.languages),
            map(previous.languages),
            current.commits,
            previous.commits,
            false,
            story.year,
          ),
        )
      }
    }
    const sample = scope?.fixes ?? activity
    if (sample) {
      const fix = repairs(sample, sample.weekdays, sample.checked, sample.merged)
      if (fix) result.push(fix)
    }
  }
  const checked = scope?.reviews
  const submitted = work?.reviews
  const reviews = checked?.reviewed ?? submitted ?? work?.reviewed ?? extras?.reviews
  if (reviews) {
    const last = checked
      ? (checked.before ?? undefined)
      : submitted !== undefined
        ? prior?.work?.reviews
        : prior?.work?.reviewed
    const verified = work && submitted !== undefined
    const byProposal = !verified && Boolean(work || checked)
    result.push({
      kind: 'review',
      stats: { count: reviews, ...(verified && last !== undefined ? { before: last } : {}) },
      hook: byProposal
        ? ['How many changes', 'did I review?']
        : ['How often did', 'I review code?'],
      reveal: verified
        ? [
            reviews,
            (reviews === 1 ? 'code review' : 'code reviews') +
              (work.reviewed === 1 ? ' on' : ' across'),
            countLabel(work.reviewed, 'proposed change') + '.',
          ]
        : byProposal
          ? [
              reviews,
              reviews === 1 ? 'change proposed' : 'changes proposed',
              'in ' + story.year + ' that I reviewed.',
            ]
          : [
              reviews,
              reviews === 1 ? 'visible code review.' : 'visible code reviews.',
              'I read the code, too.',
            ],
      evidence: verified
        ? 'Each review counts on the day I submitted it. We skip pending reviews and reviews of my own changes.'
        : byProposal
          ? 'We count each change I reviewed once, on the date someone else proposed it. A review may have happened later.'
          : 'GitHub’s calendar reports visible review contributions. A review can include several comments.',
      marks: {
        before: extras?.commits ?? 0,
        after: reviews,
        ...((work || checked) && last !== undefined
          ? {
              previousReviews:
                (verified ? countLabel(last, 'review') : countLabel(last, 'change') + ' proposed') +
                ' in ' +
                (Number(story.year) - 1),
            }
          : {}),
      },
    })
  }
  return result
}
