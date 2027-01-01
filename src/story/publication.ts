import type { Scene } from './chapters'
import { compose } from './compose'
import type { Film } from './film'
import type { SongId } from './songs'

export type Publication = {
  year: string
  levels: string
  run: [number, number]
  scenes: Pick<Scene, 'art' | 'label' | 'slide' | 'question'>[]
  song: SongId
}

export function publishable({ story, scenes, song }: Film): Publication {
  return {
    year: story.year,
    levels: story.days.map((day) => day.level).join(''),
    run: [story.run[0]!.index, story.run.length],
    scenes: scenes.map(({ label, slide, art, question }) => ({ label, slide, art, question })),
    song,
  }
}

export function replay({ year, levels, run: [start, length], scenes, song }: Publication): Film {
  const card = scenes.at(-2)!.art
  const [total, , ending] = scenes.at(-1)!.slide
  if (card.kind !== 'card' || typeof total !== 'number' || !ending)
    throw new Error('Incomplete recap.')
  const first = Date.UTC(Number(year), 0, 1)
  const days = Array.from(levels, (level, i) => ({
    date: new Date(first + i * 86_400_000).toISOString().slice(0, 10),
    level: Number(level),
    count: Number(level !== '0'),
  }))
  for (const { art } of scenes) {
    if (art.kind === 'angle' && (art.angle.kind === 'busiest' || art.angle.kind === 'first'))
      days[start]!.count = art.angle.marks.after
  }
  const story = compose(days)
  story.summary.total = total
  story.run = story.days.slice(start, start + length)
  return { story, scenes, title: card.title, song, ending, evidence: '', comparison: undefined }
}
