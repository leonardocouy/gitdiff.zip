import { FocusError, missingTopics, topics, type Focus, type Selection } from '../calendar/focus'
import { weekends } from '../calendar/weekends'
import { favorites, surprises, type Facts, type Feature } from './angles'
import { comparisonAngle, pullAngle } from './chapters'
import type { Story } from './compose'
import type { Favorite, Surprise } from './director'

const featureTopic: Record<Favorite, Focus> = {
  month: 'rhythm',
  weekendActivity: 'rhythm',
  languages: 'languages',
  projects: 'pulls',
  overview: 'rhythm',
}
const revealTopic: Record<Surprise, Focus> = {
  streak: 'rhythm',
  first: 'rhythm',
  busiest: 'rhythm',
  weekend: 'rhythm',
  guest: 'languages',
  duet: 'languages',
  breakout: 'languages',
  leader: 'languages',
  repair: 'fixes',
  review: 'reviews',
  pulls: 'pulls',
  comparison: 'comparison',
}

const missing: Partial<Record<Focus, string>> = {
  languages: 'This export has no clear language leader or change.',
  pulls: 'This export has no pull requests or issues to show.',
  reviews: 'This export has no review activity to show.',
  fixes: 'No fix or hotfix markers appeared in the titles checked.',
  comparison: 'This export has no comparable activity from last year.',
}

function comparableFacts(data: Facts, compare: boolean): Facts {
  if (compare) return { ...data, prior: data.scope?.comparison ?? data.prior }
  const { scope, insights, activity } = data
  return {
    ...data,
    prior: undefined,
    activity: activity && { ...activity, previous: null },
    insights: insights && { ...insights, previous: null },
    scope: scope && {
      rhythm: scope.rhythm,
      fixes: scope.fixes,
      languages: scope.languages && { ...scope.languages, previous: null },
      pulls: scope.pulls && { ...scope.pulls, previous: null },
      reviews: scope.reviews && { ...scope.reviews, before: null },
    },
  }
}

export function focusStory(story: Story, data: Facts, selected: Selection) {
  if (!selected.length) throw new FocusError('Choose at least one topic.')
  const absent = missingTopics(selected, data.scope)
  if (absent.length)
    throw new FocusError(
      'Run the updated command to add ' + absent.map((key) => topics[key].name).join(', ') + '.',
    )
  const facts = comparableFacts(data, selected.includes('comparison'))
  const pairs = weekends(story.days)
  const features = favorites(story, facts, pairs).filter((f) =>
    selected.includes(featureTopic[f.kind]),
  )
  const twists = surprises(story, facts, pairs).filter((t) =>
    selected.includes(revealTopic[t.kind]),
  )
  const pulls = selected.includes('pulls') && pullAngle(story.year, facts)
  const trend = selected.includes('comparison') && comparisonAngle(story, facts)
  if (pulls) twists.push(pulls)
  if (trend) twists.push(trend)
  const stack = features.find((f) => f.kind === 'languages')
  if (stack && !twists.some((t) => revealTopic[t.kind] === 'languages')) {
    twists.push({
      kind: 'leader',
      feature: stack,
      stats: stack.stats,
      hook: ['Which language', 'led the way?'],
      reveal: stack.slide,
      evidence: stack.evidence,
      marks: { before: 0, after: stack.stats.count },
    })
  }
  if (!twists.length) {
    const reason =
      selected.length === 1 ? missing[selected[0]!] : 'No highlights match these topics.'
    throw new FocusError(reason + ' Try Daily rhythm or choose a different export.')
  }
  if (!features.length) {
    const overview: Feature = {
      kind: 'overview',
      stats: { count: story.summary.active, of: story.days.length },
      slide: [story.summary.active, 'active days.'],
      evidence: story.daysLabel + ' with contributions.',
    }
    features.push(overview)
  }
  return { features, twists, facts }
}
