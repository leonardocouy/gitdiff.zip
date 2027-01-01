import type { Scene } from './chapters'
import { anotherBrief, type Brief, type Count, type Decision, type Surprise } from './director'
import { endings, finishFilm, type Film, type Prepared } from './film'

export type Cut = {
  film: Film
  next: Brief
  apply: (decision: Decision) => Cut
}

export function draft(input: Prepared, decision: Decision): Cut {
  return {
    film: finishFilm(input, decision),
    next: anotherBrief(input.brief, decision),
    apply: (choice) => draft(input, choice),
  }
}

function highlight({ art, question }: Scene): [Surprise, Count] | undefined {
  if (!question) return
  switch (art.kind) {
    case 'angle': {
      const { kind, marks } = art.angle
      if (kind === 'repair') return [kind, { count: marks.fixes!.fix + marks.fixes!.hotfix }]
      if (kind === 'breakout' || kind === 'guest')
        return [kind, { count: marks.after, before: marks.before }]
      return [kind, { count: marks.after }]
    }
    case 'feature':
      return ['leader', { count: art.feature.count }]
    case 'changes':
      return ['pulls', { count: art.rows[0]!.count }]
    case 'comparison':
      return ['comparison', { count: art.rows[0]!.count, before: art.rows[0]!.before }]
  }
}

// A reopened link can only draw from scenes the creator already shared.
export function recut(film: Film): Cut {
  const { story, scenes, song } = film
  const reveals = new Map<Surprise, Scene>()
  const surprises: Brief['surprises'] = {}
  for (const scene of scenes) {
    const candidate = highlight(scene)
    if (candidate) {
      const [topic, stats] = candidate
      surprises[topic] = stats
      reveals.set(topic, scene)
    }
  }
  const [surprise] = highlight(scenes.at(-3)!)!
  const { active, total } = story.summary
  const next = anotherBrief(
    {
      active,
      total,
      days: story.days.length,
      favorites: { overview: { count: active } },
      surprises,
    },
    { surprise, song },
  )
  return {
    film,
    next,
    apply({ title, surprise, song, tone }) {
      const reveal = reveals.get(surprise)!
      const card = scenes.at(-2)!
      if (card.art.kind !== 'card') throw new Error('Missing year card.')
      const ending = endings[surprise][tone]
      const skyline = scenes.at(-1)!
      return recut({
        ...film,
        title,
        song,
        ending,
        scenes: [
          { ...scenes[0]!, slide: reveal.question! },
          ...scenes.slice(1, -2).filter((scene) => scene !== reveal),
          reveal,
          {
            ...card,
            art: { ...card.art, title },
            slide: [card.slide[0], title + '.', card.slide[2]],
          },
          { ...skyline, slide: [skyline.slide[0], skyline.slide[1], ending] },
        ],
      })
    },
  }
}
