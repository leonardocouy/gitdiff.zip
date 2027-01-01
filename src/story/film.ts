import { format, type Facts } from './angles'
import { availableTopics, focuses, type Selection } from '../calendar/focus'
import { focusStory } from './focus'
import { chapters, type Scene, type Metric } from './chapters'
import { countLabel, type Story } from './compose'
import type { Brief, Decision, Surprise } from './director'

export const endings: Record<Surprise, Record<Decision['tone'], string>> = {
  comparison: {
    dry: 'Same me. New numbers.',
    playful: 'Plot twist.',
    warm: 'A year worth keeping.',
  },
  leader: {
    dry: 'I have a type.',
    playful: 'I speak fluent code.',
    warm: 'My language of choice.',
  },
  pulls: { dry: 'A few small changes.', playful: 'Pulling my weight.', warm: 'Piece by piece.' },
  breakout: {
    dry: 'So much for a side quest.',
    playful: 'My side quest grew up.',
    warm: 'Look how far it came.',
  },
  guest: {
    dry: 'There goes my spare time.',
    playful: 'New player unlocked.',
    warm: 'Room for something new.',
  },
  repair: {
    dry: 'My toolbox got a workout.',
    playful: 'Even bugs have plans.',
    warm: 'One fix at a time.',
  },
  weekend: { dry: 'Define “free.”', playful: 'How about next year?', warm: 'I kept showing up.' },
  duet: { dry: 'They come as a pair.', playful: 'Now that’s a duet.', warm: 'Better together.' },
  review: {
    dry: 'I read the fine print.',
    playful: 'I brought a red pen.',
    warm: 'We built it together.',
  },
  streak: {
    dry: 'One day led to another.',
    playful: 'I got on a roll.',
    warm: 'I kept showing up.',
  },
  busiest: {
    dry: 'That was quite a day.',
    playful: 'One very loud square.',
    warm: 'A day to remember.',
  },
  first: {
    dry: 'Day one, on the books.',
    playful: 'Level one unlocked.',
    warm: 'I’m getting started.',
  },
}

function coverage(story: Story, { extras, activity, insights, work }: Facts) {
  return [
    'An active day has at least 1 contribution. This calendar ends on ' +
      story.days.at(-1)!.date +
      ' UTC.',
    extras
      ? 'My calendar shows ' +
        [
          countLabel(extras.commits, 'commit'),
          countLabel(extras.reviews, 'review'),
          countLabel(extras.opened, 'pull request') +
            ' and ' +
            countLabel(extras.issues, 'issue') +
            '.',
        ].join(', ')
      : '',
    work
      ? 'GitHub search totals can differ from calendar totals. An issue reports a problem or suggests a change.'
      : '',
    extras?.restricted
      ? countLabel(extras.restricted, 'contribution') +
        (extras.restricted === 1 ? ' has' : ' have') +
        ' restricted details.' +
        (activity ? ' Project rankings cover only visible commits.' : '')
      : '',
    activity && !insights?.current.searchComplete && activity.checked < activity.merged
      ? `We sampled ${format(activity.checked)} of ${format(activity.merged)} titles, starting with the most recently opened changes.`
      : '',
    insights
      ? `GitHub found ${countLabel(insights.current.matched, 'merged change')}.${insights.current.excludedAuthors ? ` We excluded ${format(insights.current.excludedAuthors)} by other authors.` : ''}`
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

export function prepareFilm(story: Story, data: Facts = {}, selection?: Selection) {
  const available = availableTopics(Number(story.year))
  const selected =
    selection ?? (data.scope ? focuses.filter((key) => key in data.scope!) : available)
  const { features, twists, facts } = focusStory(story, data, selected)
  const all = available.every((key) => selected.includes(key))
  const brief: Brief = {
    active: story.summary.active,
    days: story.days.length,
    total: story.summary.total,
    ...(all && facts.activity && facts.extras?.restricted
      ? { restricted: facts.extras.restricted }
      : {}),
    favorites: Object.fromEntries(features.map((f) => [f.kind, f.stats])),
    surprises: Object.fromEntries(twists.map((f) => [f.kind, f.stats])),
  }
  return {
    story,
    features,
    twists,
    facts,
    selected,
    brief,
    coverage: coverage(story, all ? facts : {}),
  }
}

function comparisonCard(
  scenes: Scene[],
  { work, prior, insights, scope }: Facts,
  selected: Selection,
) {
  const trend = scenes.find((s) => s.art.kind === 'comparison')
  const changes = scenes.flatMap(({ art }) => (art.kind === 'changes' ? art.rows : []))
  if (!prior || trend?.art.kind !== 'comparison') return
  const rows: Required<Metric>[] = []
  for (const { label, count, before } of [...trend.art.rows, ...changes]) {
    if (before !== undefined) rows.push({ label, count, before })
  }
  if (selected.includes('reviews')) {
    if (work?.reviews !== undefined && prior.work?.reviews !== undefined)
      rows.push({ label: 'Code reviews', count: work.reviews, before: prior.work.reviews })
    else if (work?.reviews === undefined && prior.work?.reviews === undefined) {
      const count = scope?.reviews?.reviewed ?? work?.reviewed
      const before = scope?.reviews?.before ?? prior.work?.reviewed
      if (count !== undefined && before !== undefined)
        rows.push({ label: 'Changes I reviewed\nby proposal date', count, before })
    }
  }
  if (insights?.current.searchComplete && insights.previous?.searchComplete) {
    const { current, previous } = insights
    if (selected.includes('fixes'))
      rows.push({
        label: 'Fixes by title',
        count: current.fix + current.hotfix,
        before: previous.fix + previous.hotfix,
      })
    if (selected.includes('pulls'))
      rows.push({ label: 'Projects', count: current.projects, before: previous.projects })
  }
  return { year: trend.art.year, previous: prior.start.slice(0, 4), rows, slide: trend.slide }
}
export type Comparison = NonNullable<ReturnType<typeof comparisonCard>>

export type Prepared = ReturnType<typeof prepareFilm>

export function finishFilm(input: Prepared, decision: Decision) {
  const { story, features, twists } = input
  const favorite = features.find((f) => f.kind === decision.favorite)
  const edit = twists.find((s) => s.kind === decision.surprise)
  if (!favorite || !edit) throw new Error('This story needs a different selection.')
  const ending = endings[edit.kind][decision.tone]
  const scenes = chapters(
    story,
    features,
    twists,
    favorite,
    edit,
    decision.title,
    ending,
    input.facts,
    input.selected.includes('rhythm'),
  )
  return {
    story,
    scenes,
    title: decision.title,
    comparison: comparisonCard(scenes, input.facts, input.selected),
    song: decision.song,
    ending,
    evidence: [...scenes.map((scene) => scene.evidence), input.coverage]
      .filter(Boolean)
      .join('\n\n'),
  }
}
export type Film = ReturnType<typeof finishFilm>
