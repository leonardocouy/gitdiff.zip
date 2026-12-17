import { countLabel, type Story } from './compose'

export function describe(story: Story) {
  const { summary, days, run, runRange } = story
  const total = countLabel(summary.total, 'GitHub contribution')
  const runText =
    story.focus === 'streak'
      ? countLabel(run.length, 'day') +
        ' in a row, ' +
        runRange +
        '. ' +
        (story.ongoing ? 'Still going.' : 'My longest streak.')
      : story.focus === 'busiest'
        ? 'My busiest day was ' +
          runRange +
          ' with ' +
          countLabel(run[0]!.count, 'contribution') +
          '.'
        : 'Every streak starts with one.'
  const highlight = story.highlights
    .map((group) => group.title)
    .join(story.highlightLabel === 'That includes' ? ' and ' : ', ')
  return {
    total,
    dates: story.dateRange + ', ' + story.year,
    transcript: [
      'One green square. One day I worked on software.',
      story.daysLabel + ' out of ' + days.length + ' ' + story.period + '.',
      story.highlightLabel +
        (story.highlightLabel === 'That includes' ? ' ' : '. ') +
        highlight +
        '.',
      runText,
      total + '.',
      story.focus === 'first' ? 'Just getting started.' : 'What a year.',
    ].join(' '),
  }
}
