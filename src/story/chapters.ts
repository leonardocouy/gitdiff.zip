import { format, type Angle, type Facts, type Feature, type Slide, type Metric } from './angles'
import { countLabel, shortDate, type Story } from './compose'
import { maxScenes } from './timeline'

export type Day = Pick<Story['days'][number], 'date' | 'count'>
export type { Metric } from './angles'
export type Art =
  | { kind: 'opening' | 'days' | 'skyline' }
  | { kind: 'date'; day: Day }
  | { kind: 'chart'; values: number[]; peak: number; period: 'month' | 'weekday' }
  | { kind: 'milestone'; target: number }
  | { kind: 'feature'; feature: Pick<Feature, 'kind' | 'ranks' | 'weekends'> & { count: number } }
  | {
      kind: 'angle'
      angle: Pick<Exclude<Angle, { kind: 'leader' | 'pulls' | 'comparison' }>, 'kind' | 'marks'>
    }
  | { kind: 'changes' | 'comparison'; year: string; rows: Metric[] }
  | { kind: 'card'; title: string; weeks: number; showRun: boolean }

export type Scene = {
  label: string
  slide: Slide
  art: Art
  evidence?: string
  question?: Slide
}

const featureLabels = {
  overview: 'Active days',
  languages: 'Languages',
  month: 'Top month',
  projects: 'Projects',
  weekendActivity: 'Weekend activity',
}
const angleLabels = {
  streak: 'Streak',
  weekend: 'Weekends',
  repair: 'Fixes',
  guest: 'New arrival',
  duet: 'Duet',
  review: 'Reviews',
  first: 'First day',
  busiest: 'Peak day',
  breakout: 'Breakout',
}

function featureScene(feature: Feature): Scene {
  return {
    label: featureLabels[feature.kind],
    slide: feature.slide,
    art: {
      kind: 'feature',
      feature: {
        kind: feature.kind,
        count: feature.stats.count,
        ranks: feature.ranks,
        weekends: feature.weekends,
      },
    },
    evidence: feature.evidence,
  }
}

function angleScene(angle: Angle): Scene {
  if (angle.kind === 'leader') return { ...featureScene(angle.feature), question: angle.hook }
  if ('rows' in angle)
    return {
      label: angle.kind === 'pulls' ? 'Pull requests' : 'Year over year',
      slide: angle.reveal,
      question: angle.hook,
      art: {
        kind: angle.kind === 'pulls' ? 'changes' : 'comparison',
        year: angle.year,
        rows: angle.rows,
      },
      evidence: angle.evidence,
    }
  return {
    label: angleLabels[angle.kind],
    slide: angle.reveal,
    question: angle.hook,
    art: {
      kind: 'angle',
      angle: {
        kind: angle.kind,
        marks:
          angle.kind === 'review'
            ? { before: 0, after: angle.marks.after, previousReviews: angle.marks.previousReviews }
            : angle.marks,
      },
    },
    evidence: angle.evidence,
  }
}

function chart(story: Story, period: 'month' | 'weekday'): Scene | undefined {
  const monthly = period === 'month'
  const values = Array<number>(monthly ? 12 : 7).fill(0)
  for (const day of story.days) {
    const index = monthly ? new Date(day.date).getUTCMonth() : (day.weekday + 6) % 7
    values[index]! += day.count
  }
  if (values.filter(Boolean).length < 3) return
  const top = Math.max(...values)
  const peak = values.indexOf(top)
  if (values.lastIndexOf(top) !== peak) return
  const name = new Date(
    Date.UTC(2024, monthly ? peak : 0, monthly ? 1 : peak + 1),
  ).toLocaleDateString('en-US', { [period]: 'long', timeZone: 'UTC' })
  const noun = monthly ? name : name + 's'
  return {
    label: monthly ? 'Peak month' : 'Top weekday',
    slide: [
      noun,
      countLabel(top, 'contribution') + '.',
      monthly ? 'My busiest month.' : 'My busiest weekday.',
    ],
    art: { kind: 'chart', values, peak, period },
    evidence: noun + ' had ' + format(top) + ' contributions, more than any other ' + period + '.',
  }
}

function milestone(story: Story): Scene | undefined {
  const { total } = story.summary
  const scale = 10 ** Math.floor(Math.log10(total))
  const target = total >= 5 * scale ? 5 * scale : total >= 2 * scale ? 2 * scale : scale
  if (target < 10 || target === total) return
  let cumulative = 0
  for (const day of story.days) {
    cumulative += day.count
    if (cumulative < target) continue
    if (cumulative === day.count || cumulative === total) return
    return {
      label: 'Milestone',
      slide: [target, 'contributions', 'by ' + shortDate(day.date) + '.'],
      art: { kind: 'milestone', target },
      evidence: 'I reached ' + format(target) + ' on ' + shortDate(day.date) + '.',
    }
  }
}

export function comparisonAngle(story: Story, { prior }: Facts): Angle | undefined {
  if (!prior?.total) return
  const year = prior.start.slice(0, 4)
  const { total, active } = story.summary
  const diff = total - prior.total
  const ratio = total / prior.total
  const slide: Slide =
    ratio >= 1.2
      ? [
          ratio.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '×',
          'as many contributions',
          'as in ' + year + '.',
        ]
      : diff === 0
        ? ['A tie.', 'Same contribution count', 'as in ' + year + '.']
        : [
            (diff > 0 ? '+' : '−') + format(Math.abs(diff)),
            Math.abs(diff) === 1 ? 'contribution' : 'contributions',
            'compared with ' + year + '.',
          ]
  return {
    kind: 'comparison',
    hook: ['How did this year', 'compare?'],
    reveal: slide,
    stats: { count: total, before: prior.total },
    marks: { before: prior.total, after: total },
    year: story.year,
    rows: [
      { label: 'Contributions', before: prior.total, count: total },
      { label: 'Active days', before: prior.active, count: active },
    ],
    evidence: `We compared ${prior.start} through ${prior.end} with ${story.days[0]!.date} through ${story.days.at(-1)!.date}. We round ratios to 1 decimal place.`,
  }
}

export function pullAngle(
  year: string,
  { work, prior, activity, insights, extras, scope }: Facts,
): Angle | undefined {
  const pulls = scope?.pulls
  const opened = pulls?.current.opened ?? work?.opened ?? extras?.opened
  const issues = pulls?.current.issues ?? work?.issues ?? extras?.issues
  const current = insights?.current.searchComplete ? insights.current : undefined
  const merged = pulls?.current.merged ?? current?.merged ?? activity?.merged
  if (opened === undefined || issues === undefined || (!opened && !issues && !merged)) return
  const last = insights?.previous?.searchComplete ? insights.previous : undefined
  const lastMerged = pulls?.previous?.merged ?? last?.merged ?? activity?.previous?.merged
  const before = pulls?.previous ?? (lastMerged !== undefined && work ? prior?.work : undefined)
  const rows: Metric[] = [{ label: 'Changes proposed', count: opened, before: before?.opened }]
  if (merged !== undefined)
    rows.push({ label: 'Changes merged', count: merged, before: before ? lastMerged : undefined })
  rows.push({ label: 'Issues opened', count: issues, before: before?.issues })
  const count = merged || opened || issues
  const lastCount = merged ? lastMerged : opened ? before?.opened : before?.issues
  return {
    kind: 'pulls',
    year,
    rows,
    hook: ['What did I', 'set in motion?'],
    stats: {
      count,
      opened,
      issues,
      ...(merged !== undefined ? { merged } : {}),
      ...(lastCount !== undefined ? { before: lastCount } : {}),
    },
    marks: { before: lastCount ?? 0, after: count },
    reveal: current?.projects
      ? [
          current.projects,
          current.projects === 1 ? 'project accepted' : 'projects accepted',
          'my changes.',
        ]
      : ['Changes and issues.', work || pulls ? 'From GitHub search.' : 'From my GitHub calendar.'],
    evidence:
      (current
        ? 'We checked who proposed each change and when it merged. '
        : work || pulls
          ? 'The short command uses GitHub search without checking each author. '
          : 'These counts cover visible contributions. ') +
      'A pull request proposes a change. We count proposals and merges on their own dates.',
  }
}

export function chapters(
  story: Story,
  features: Feature[],
  twists: Angle[],
  favorite: Feature,
  edit: Angle,
  title: string,
  ending: string,
  facts: Facts,
  showRhythm: boolean,
) {
  const { days, summary } = story
  const active = days.filter((day) => day.count)
  const first = active[0]!
  const peak = days[summary.busiest]!
  const weeks = new Set(active.map((day) => day.week)).size
  const opening: Scene = { label: 'Opening', slide: edit.hook, art: { kind: 'opening' } }
  const weekly = (summary.active * 7) / days.length
  let pace: string | undefined
  if (showRhythm && days.length >= 28 && weekly >= 1) {
    if (summary.active === days.length) pace = 'Every single day.'
    else if (Math.round(weekly) === 7) pace = 'Almost every day.'
    else pace = 'About ' + countLabel(Math.round(weekly), 'day') + ' a week.'
  }
  const rhythm: Scene = {
    label: 'Active days',
    slide: pace
      ? [summary.active, 'days active on GitHub.', pace]
      : [summary.active, 'days active on GitHub', story.period + '.'],
    art: { kind: 'days' },
    evidence: pace
      ? story.daysLabel +
        ' active out of ' +
        days.length +
        '. The weekly average includes partial weeks.'
      : undefined,
  }
  const card: Scene = {
    label: 'Year card',
    slide: ['My year in code.', title + '.', countLabel(weeks, 'active week') + '.'],
    art: { kind: 'card', title, weeks, showRun: showRhythm && summary.active > 1 },
    evidence:
      'Active weeks start on Sunday and include at least 1 contribution. AI picked my nickname.',
  }
  const skyline: Scene = {
    label: 'Skyline',
    art: { kind: 'skyline' },
    slide: [
      summary.total,
      (summary.total === 1 ? 'GitHub contribution' : 'GitHub contributions') +
        ' across ' +
        story.daysLabel +
        '.',
      ending,
    ],
  }
  const endingScenes = [angleScene(edit), card, skyline]
  if (summary.active === 1) return [opening, ...endingScenes]

  const start: Scene = {
    label: 'First day',
    slide: [shortDate(first.date), 'My first contribution', story.period + '.'],
    art: { kind: 'date', day: { date: first.date, count: first.count } },
    evidence: shortDate(first.date) + ' was my first active day in ' + story.year + '.',
  }
  const best: Scene = {
    label: 'Peak day',
    slide: [peak.count, 'contributions on', shortDate(peak.date) + '.'],
    art: { kind: 'date', day: { date: peak.date, count: peak.count } },
    evidence: shortDate(peak.date) + ' had my highest daily contribution count.',
  }
  const other = (kind: Angle['kind']) => {
    const item = twists.find((a) => a.kind === kind && a !== edit)
    return item && angleScene(item)
  }
  const changes = other('pulls')
  const comparison = other('comparison')
  const languages =
    edit.kind !== 'leader' && features.find((f) => f.kind === 'languages' && f !== favorite)
  const projects =
    edit.kind !== 'pulls' && features.find((f) => f.kind === 'projects' && f !== favorite)
  const secondary = languages
    ? featureScene(languages)
    : projects && !changes
      ? featureScene(projects)
      : undefined
  const reviews = other('review')
  const fixes = other('repair')
  const sideStory = other('breakout') ?? other('guest') ?? other('duet')
  const month = showRhythm && favorite.kind !== 'month' ? chart(story, 'month') : undefined
  const streak = other('streak')
  const weekend = favorite.kind !== 'weekendActivity' ? other('weekend') : undefined
  const weekday = showRhythm ? chart(story, 'weekday') : undefined
  const record =
    showRhythm && edit.kind !== 'busiest' && peak !== first && peak.count > 1 ? best : undefined
  const threshold = showRhythm ? milestone(story) : undefined
  const firstDay =
    showRhythm && active.length > 3 && !(edit.kind === 'busiest' && first === peak)
      ? start
      : undefined
  const included =
    favorite.kind === 'overview' ||
    (favorite.kind === 'languages' && edit.kind === 'leader') ||
    (favorite.kind === 'projects' &&
      edit.kind === 'pulls' &&
      facts.insights?.current.searchComplete)
  const primary = included
    ? undefined
    : favorite.kind === 'projects' && facts.insights?.current.searchComplete && changes
      ? changes
      : featureScene(favorite)
  const work = primary === changes ? undefined : changes
  const core = [opening, rhythm, ...(primary ? [primary] : []), ...endingScenes]
  // Prefer independent facts from the signed-in export. Use the calendar to fill remaining slots.
  const extras = [
    comparison,
    work,
    secondary,
    reviews,
    fixes,
    streak,
    weekend,
    month,
    sideStory,
    firstDay,
    weekday,
    threshold,
    record,
  ]
    .filter((scene): scene is Scene => !!scene)
    .slice(0, maxScenes - core.length)
  return [
    opening,
    firstDay,
    rhythm,
    month,
    weekday,
    streak,
    record,
    weekend,
    threshold,
    work,
    reviews,
    secondary,
    primary,
    fixes,
    sideStory,
    comparison,
    ...endingScenes,
  ].filter((scene): scene is Scene => !!scene && (core.includes(scene) || extras.includes(scene)))
}
