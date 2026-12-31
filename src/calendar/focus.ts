export const topics = {
  languages: { name: 'Languages', detail: 'Top 5 project languages', icon: 'code' },
  pulls: {
    name: 'Pull requests',
    detail: 'Proposals, merges and issues',
    icon: 'git-pull-request',
  },
  reviews: { name: 'Code reviews', detail: 'Changes you reviewed', icon: 'code-review' },
  fixes: { name: 'Fixes', detail: 'Titles marked fix or hotfix', icon: 'bug' },
  rhythm: { name: 'Daily rhythm', detail: 'Streaks, peaks and weekends', icon: 'calendar' },
  comparison: { name: 'Year over year', detail: 'Compare matching dates', icon: 'git-compare' },
} as const
export type Focus = keyof typeof topics
export type Selection = readonly Focus[]
export const focuses = Object.keys(topics) as Focus[]

export function availableTopics(year: number) {
  return year === 2008 ? focuses.filter((key) => key !== 'comparison') : focuses
}

export function missingTopics(selected: Selection, scope?: object) {
  return scope ? selected.filter((key) => key !== 'rhythm' && !Object.hasOwn(scope, key)) : []
}

export class FocusError extends Error {}
