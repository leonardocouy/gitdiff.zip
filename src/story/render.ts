import type { Story } from './compose'
import { createRenderer as skyline } from './draw'
import type { Style } from './styles'
import { width, height, fps } from './timeline'
import { captions, shot } from './templates/stage'
import { orbit, orbitInk, orbitAccent } from './templates/orbit'
import { arcade, arcadeInk, arcadeAccent } from './templates/arcade'
import { vinyl, vinylInk, vinylAccent } from './templates/vinyl'
import { bloom, bloomInk, bloomAccent } from './templates/bloom'
import { rally, rallyInk, rallyAccent } from './templates/rally'

const templates = {
  orbit: [orbit, orbitInk, orbitAccent],
  arcade: [arcade, arcadeInk, arcadeAccent],
  vinyl: [vinyl, vinylInk, vinylAccent],
  bloom: [bloom, bloomInk, bloomAccent],
  rally: [rally, rallyInk, rallyAccent],
} as const

export function createRenderer(canvas: HTMLCanvasElement, story: Story, style: Style) {
  if (style.id === 'skyline') return skyline(canvas, story)
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('This browser cannot draw the video.')
  const [create, ink, accent] = templates[style.id]
  const draw = create(context, story)
  return (frame: number) => {
    const cue = shot(frame / fps, style.bpm)
    draw(cue)
    captions(context, story, style, cue, ink, accent)
  }
}
