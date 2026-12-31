import { downloadZip } from 'client-zip'
import { brandCard, formats, type Card, type Format } from '../story/brand'
import type { Story } from '../story/compose'
import { countLabel } from '../story/compose'

const cards: Card[] = ['cover', 'activity', 'closing']
const sizes: Format[] = ['story', 'feed', 'wide']

function image(story: Story, type: Card, format: Format, scale = 1) {
  const [width, height] = formats[format]
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = height * scale
  const c = canvas.getContext('2d', { alpha: false })!
  c.scale(scale, scale)
  brandCard(c, story, type, format)
  return canvas
}

export function previews(story: Story) {
  const titles = {
    cover: 'You made a diff.',
    activity: countLabel(story.summary.active, 'active day'),
    closing: 'See you next push. ' + countLabel(story.summary.total, 'contribution'),
  }
  return cards.map((type) => {
    const canvas = image(story, type, 'story', 0.25)
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', story.dateRange + ', ' + story.year + '. ' + titles[type])
    return canvas
  })
}

export function cardPack(story: Story, signal: AbortSignal) {
  async function* entries() {
    for (const format of sizes) {
      for (const [index, type] of cards.entries()) {
        signal.throwIfAborted()
        const canvas = image(story, type, format)
        const data = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png'),
        )
        canvas.width = canvas.height = 0
        if (!data) throw new Error('Cannot produce the share card.')
        yield { name: format + '/0' + (index + 1) + '-' + type + '.png', input: data }
      }
    }
  }
  return downloadZip(entries()).blob()
}
