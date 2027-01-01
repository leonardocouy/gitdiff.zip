import { brandCard } from './brand'
import { skyline } from './draw'
import { songs } from './songs'
import { width, height, sceneFrames } from './timeline'
import { format, type Slide } from './angles'
import type { Film } from './film'
import { shot, type Cue, type Pen, type Shot } from './templates/stage'
import { frame, edge, header, ink, bright, arrive, layer, label } from './templates/common'
import { circuit } from './templates/circuit'
import { terminal } from './templates/terminal'
import { radar, patrol } from './templates/radar'
import { changes, comparison, reviews } from './templates/activity'
import { orbit } from './templates/orbit'
import { merge } from './templates/merge'
import { ranking, calendarMonth } from './templates/favorite'

import type { Art } from './chapters'
import { flipDate, equalizer } from './templates/calendar'
import { streak, meter } from './templates/path'
import { yearCard } from './templates/card'

type Illustration = { cue: Cue; paint: (point: Shot) => void }

function illustration(c: Pen, film: Film, art: Art): Illustration {
  const { story } = film
  switch (art.kind) {
    case 'opening':
      return {
        cue: 0,
        paint: (q) =>
          brandCard(c, story, 'cover', 'story', q.since, film.scenes[0]!.slide.join(' ')),
      }
    case 'days':
      return { cue: 1, paint: circuit(c, story) }
    case 'date':
      return { cue: 2, paint: flipDate(c, art.day) }
    case 'chart':
      return { cue: 2, paint: equalizer(c, art) }
    case 'milestone':
      return { cue: 2, paint: meter(c, story, art.target) }
    case 'changes':
      return { cue: 2, paint: changes(c, art.rows, art.year) }
    case 'comparison':
      return { cue: 2, paint: comparison(c, art.rows, art.year) }
    case 'feature': {
      const { feature } = art
      const paint = feature.ranks
        ? ranking(c, feature.ranks)
        : feature.weekends
          ? radar(c, story, feature.weekends)
          : feature.kind === 'projects'
            ? orbit(c, story, feature.count)
            : calendarMonth(c, story)
      return { cue: 2, paint }
    }
    case 'angle': {
      const subject = { ...story, edit: art.angle }
      switch (art.angle.kind) {
        case 'repair':
          return { cue: 3, paint: patrol(c, subject) }
        case 'weekend':
        case 'duet':
          return { cue: 3, paint: merge(c, subject, true) }
        case 'review':
          return { cue: 3, paint: reviews(c, art.angle) }
        case 'streak':
          return { cue: 3, paint: streak(c, story.run) }
        case 'first':
        case 'busiest':
          return { cue: 3, paint: flipDate(c, story.run[0]!) }
        case 'breakout':
        case 'guest':
          return { cue: 3, paint: terminal(c, subject) }
      }
    }
    case 'card':
      return { cue: 2, paint: yearCard(c, story, art.title, art.weeks, art.showRun) }
    case 'skyline':
      return { cue: 4, paint: skyline(c, story, film.ending) }
  }
}

export function createRenderer(canvas: HTMLCanvasElement, film: Film) {
  const { story, song, scenes } = film
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { alpha: false })
  if (!c) throw new Error('This browser cannot draw the video.')
  const bpm = songs.find((item) => item.id === song)!.bpm
  const panels = scenes.map((scene) => illustration(c, film, scene.art))
  return (n: number) => {
    const index = Math.floor(n / sceneFrames)
    const progress = n / (scenes.length * sceneFrames - 1)
    const panel = panels[index]!
    const q = shot(n, bpm, panel.cue)
    const scene = scenes[index]!
    if (scene.art.kind === 'opening') return panel.paint(q)
    if (scene.art.kind === 'skyline' && q.since >= 3.2)
      return brandCard(c, story, 'closing', 'story', q.since - 3.2)
    if (scene.art.kind !== 'skyline') frame(c)
    layer(c, 1 - 0.68 * q.exit, () => panel.paint(q))
    if (scene.art.kind !== 'card' && scene.art.kind !== 'skyline') {
      edge(c)
      caption(c, scene.slide, q)
    }
    header(c, progress, story.year, story.dateRange)
  }
}

function caption(c: Pen, [lead, second, third]: Slide, { scene, since, exit }: Shot) {
  const number = typeof lead === 'number'
  const value = number ? format(Math.max(1, Math.round(lead * arrive(since, 0, 0.88)))) : lead
  function phrase(
    text: string,
    base: number,
    size: number,
    weight: number,
    color: string,
    delay: number,
  ) {
    const shown = arrive(since, delay, delay + 0.41)
    layer(c, shown * (1 - exit), () =>
      label(c, text, 540, base + 42 * (1 - shown) - 32 * exit, size, weight, color),
    )
  }
  const grouped = number && lead >= 1000
  phrase(
    value,
    grouped ? 566 : number ? 589 : 551,
    grouped ? 214 : number ? 233 : 161,
    900,
    bright,
    0,
  )
  phrase(second, number ? 698 : 675, 90, 680, ink, 0.12)
  if (third)
    phrase(
      third,
      number ? 798 : 787,
      scene === 3 ? 94 : 81,
      scene === 3 ? 726 : 635,
      scene === 3 ? bright : ink,
      scene === 3 ? 0.38 : 0.24,
    )
}
