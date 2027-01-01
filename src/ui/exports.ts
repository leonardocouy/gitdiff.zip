import type { EventName } from '../analytics/events'
import type { Film } from '../story/film'
import { movieRange } from '../story/timeline'
import { loadFonts, type player } from './player'

type Saved = { file: File; url: string }

export function downloads(
  film: Film,
  lifetime: AbortSignal,
  { pause, snapshot, loadMix }: Pick<ReturnType<typeof player>, 'pause' | 'snapshot' | 'loadMix'>,
  measure: (event: EventName) => void,
) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const cards = get<HTMLDetailsElement>('cards')
  const previews = get('previews')
  const pack = get<HTMLAnchorElement>('pack')
  const status = get('pack-status')
  let preparing = false
  cards.open = false
  cards.addEventListener(
    'toggle',
    async () => {
      if (!cards.open || !pack.hidden || preparing) return
      pause()
      preparing = true
      status.textContent = 'Preparing cards…'
      try {
        const [images] = await Promise.all([import('../export/cards'), loadFonts()])
        if (lifetime.aborted) return
        previews.replaceChildren(...images.previews(film.story))
        const zip = await images.cardPack(film.story, lifetime)
        if (lifetime.aborted) return
        pack.href = URL.createObjectURL(zip)
        pack.download = 'gitdiff-' + film.story.year + '.zip'
        pack.hidden = false
        status.textContent = ''
      } catch {
        if (!lifetime.aborted)
          status.textContent = 'We couldn’t create the ZIP. Reopen Share cards to try again.'
      } finally {
        preparing = false
      }
    },
    { signal: lifetime },
  )
  const progress = get<HTMLProgressElement>('progress')
  const cancel = get<HTMLButtonElement>('cancel')
  const result = get('result')
  const movie = get('film').parentElement!
  const image = get<HTMLButtonElement>('image')
  const compare = get<HTMLButtonElement>('compare-download')
  function filename(scene?: number) {
    const suffix = scene === undefined ? '' : '-scene-' + String(scene + 1).padStart(2, '0')
    return 'gitdiff-' + film.story.year + suffix
  }
  const saved = new Map<number | undefined, Saved>()
  let current = 0
  let controller: AbortController | undefined

  function buttons(prefix: string) {
    const save = get<HTMLButtonElement>(prefix + 'save')
    const link = get<HTMLAnchorElement>(prefix + 'download')
    const share = get<HTMLButtonElement>(prefix + 'share')
    const clip = prefix === 'scene-'
    const target = () => (clip ? current : undefined)
    save.addEventListener('click', () => render(target()), { signal: lifetime })
    link.addEventListener('click', () => measure('download_requested'), { signal: lifetime })
    share.addEventListener(
      'click',
      async () => {
        const data = saved.get(target())
        if (!data) return
        pause()
        try {
          await navigator.share({ files: [data.file] })
          measure('share_completed')
        } catch (error) {
          if (!lifetime.aborted && !(error instanceof DOMException && error.name === 'AbortError'))
            result.textContent =
              'We couldn’t share the file. Download it and share it from your device.'
        }
      },
      { signal: lifetime },
    )
    function update() {
      if (clip) {
        save.querySelector('span')!.textContent = 'Export scene ' + (current + 1)
        link.querySelector('span')!.textContent = 'Download scene ' + (current + 1)
        share.setAttribute('aria-label', 'Share scene ' + (current + 1))
      }
      const data = saved.get(target())
      save.hidden = !!data
      save.disabled = lifetime.aborted
      link.hidden = !data
      share.hidden = !data || !navigator.canShare?.({ files: [data.file] })
      if (data) {
        link.href = data.url
        link.download = data.file.name
      } else {
        link.removeAttribute('href')
        link.removeAttribute('download')
      }
    }
    return { save, link, update }
  }
  const full = buttons('')
  const clip = buttons('scene-')
  function busy(active: boolean) {
    const studio = document.getElementById('studio')
    if (studio) studio.inert = active
    movie.inert = get('transcript').inert = image.disabled = compare.disabled = active
    get('encoding').hidden = !active
    get('full-file').hidden = get('scene-file').hidden = active
  }
  async function render(index?: number) {
    pause()
    controller = new AbortController()
    const { signal } = controller
    const tools = index === undefined ? full : clip
    measure('export_started')
    busy(true)
    progress.value = 0
    progress.max = movieRange(film.scenes.length, index).frames
    cancel.focus()
    result.textContent =
      index === undefined ? 'Creating your MP4…' : 'Creating scene ' + (index + 1) + '…'
    try {
      // Dynamic imports keep downloading after cancellation. Never start an abandoned encode.
      const cancelled = new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
      const [{ exportMovie }, mix] = await Promise.race([
        Promise.all([import('../export/mp4'), loadMix(), loadFonts()]),
        cancelled,
      ])
      const buffer = await exportMovie(
        film,
        mix,
        signal,
        (n) => {
          if (!signal.aborted) progress.value = n
        },
        index,
      )
      signal.throwIfAborted()
      const file = new File([buffer], filename(index) + '.mp4', { type: 'video/mp4' })
      saved.set(index, { file, url: URL.createObjectURL(file) })
      tools.update()
      measure('export_completed')
      result.textContent =
        index === undefined ? 'Your video is ready.' : 'Scene ' + (index + 1) + ' is ready.'
    } catch (error) {
      if (lifetime.aborted) return
      if (signal.aborted) {
        measure('export_cancelled')
        result.textContent = 'Export cancelled.'
      } else {
        const unsupported = error instanceof DOMException && error.name === 'NotSupportedError'
        measure(unsupported ? 'export_unsupported' : 'export_failed')
        result.textContent = unsupported
          ? 'This browser can’t export MP4s. Try the latest Chrome or Safari, or save a PNG.'
          : 'We couldn’t export the video. Try again or save a scene as a PNG.'
      }
    } finally {
      if (!lifetime.aborted) {
        busy(false)
        const focus = tools.link.hidden ? tools.save : tools.link
        focus.focus()
      }
    }
  }

  // Keep the blob available while Safari waits for download confirmation.
  let imageUrl: string | undefined
  async function saveImage(source: Promise<HTMLCanvasElement | undefined>, name: string) {
    try {
      const canvas = await source
      if (!canvas || lifetime.aborted) return
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (lifetime.aborted) return
      if (!png) throw new Error('Cannot encode the image.')
      if (imageUrl) URL.revokeObjectURL(imageUrl)
      imageUrl = URL.createObjectURL(png)
      const link = document.createElement('a')
      link.href = imageUrl
      link.download = name + '.png'
      link.click()
      result.textContent = ''
    } catch {
      if (!lifetime.aborted) result.textContent = 'We couldn’t save the image. Try again.'
    }
  }
  image.addEventListener('click', () => saveImage(snapshot(current), filename(current)), {
    signal: lifetime,
  })
  const card = film.comparison
  if (card) {
    const comparisonImage = async () => {
      const [{ drawComparison }] = await Promise.all([
        import('../story/templates/comparison'),
        loadFonts(),
      ])
      if (!lifetime.aborted) return drawComparison(card, film.story.dateRange)
    }
    compare.addEventListener(
      'click',
      () => saveImage(comparisonImage(), 'gitdiff-' + card.previous + '-' + card.year),
      { signal: lifetime },
    )
  }
  cancel.addEventListener('click', () => controller?.abort(), { signal: lifetime })
  lifetime.addEventListener(
    'abort',
    () => {
      controller?.abort()
      if (imageUrl) URL.revokeObjectURL(imageUrl)
      for (const { url } of saved.values()) URL.revokeObjectURL(url)
      saved.clear()
      if (pack.hasAttribute('href')) URL.revokeObjectURL(pack.href)
      pack.removeAttribute('href')
      pack.hidden = true
      status.textContent = ''
      previews.replaceChildren()
      busy(false)
      full.update()
      clip.update()
      result.textContent = ''
    },
    { once: true },
  )
  full.update()
  return (index: number) => {
    current = index
    image.disabled = false
    image.querySelector('span')!.textContent = 'Save scene ' + (index + 1) + ' as PNG'
    clip.update()
    result.textContent = ''
  }
}
