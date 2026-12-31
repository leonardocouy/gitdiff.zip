import { format } from './angles'
import { countLabel } from './compose'
import type { Film } from './film'
import { sceneFrames, fps } from './timeline'

export function describe({ story, scenes }: Film) {
  const lines = scenes.map(({ slide, art }) => {
    const phrases = slide.map((value) => (typeof value === 'number' ? format(value) : value))
    if (
      art.kind === 'chart' ||
      (art.kind === 'date' && typeof slide[0] === 'string') ||
      (art.kind === 'feature' && art.feature.kind === 'month') ||
      (art.kind === 'angle' && (art.angle.kind === 'first' || art.angle.kind === 'busiest'))
    )
      phrases[0] += '.'
    const line = phrases.filter(Boolean).join(' ')
    if (art.kind === 'opening') return story.year + '. You made a diff. ' + line
    if (art.kind === 'skyline') return line + ' See you next push.'
    if (art.kind === 'feature' && art.feature.ranks) {
      return [line, ...art.feature.ranks.map((r) => r.name + ', ' + format(r.count) + '.')].join(
        ' ',
      )
    }
    if (art.kind === 'changes' || art.kind === 'comparison') {
      const previous = Number(art.year) - 1
      return [
        line,
        ...art.rows.map((row) =>
          row.before === undefined
            ? row.label + ' — ' + format(row.count) + '.'
            : row.label +
              ' — ' +
              format(row.before) +
              ' in ' +
              previous +
              ', ' +
              format(row.count) +
              ' in ' +
              art.year +
              '.',
        ),
      ].join(' ')
    }
    if (art.kind === 'angle') {
      const { fixes, previousReviews } = art.angle.marks
      if (fixes)
        return [
          line,
          'fix: ' + format(fixes.fix) + '.',
          'hotfix: ' + format(fixes.hotfix) + '.',
          fixes.peak ? fixes.peak + '.' : '',
        ]
          .filter(Boolean)
          .join(' ')
      if (previousReviews) return line + ' ' + previousReviews + '.'
    }
    if (art.kind === 'card') {
      const stat = !art.showRun
        ? countLabel(story.summary.total, 'contribution')
        : 'Longest streak · ' + countLabel(story.summary.longestRun, 'day')
      return line + ' ' + countLabel(story.summary.active, 'active day') + '. ' + stat + '.'
    }
    if (art.kind === 'date' && typeof slide[0] !== 'number')
      return line + ' ' + countLabel(art.day.count, 'contribution') + '.'
    return line
  })
  return {
    lines,
    transcript: lines.join(' '),
    total: countLabel(story.summary.total, 'GitHub contribution'),
    dates: story.dateRange + ', ' + story.year,
    runtime: '0:' + String(Math.round((scenes.length * sceneFrames) / fps)).padStart(2, '0'),
  }
}
