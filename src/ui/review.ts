import type { Story } from '../story/compose'
import { describe } from '../story/transcript'
import { track } from '../analytics/track'
import type { EventName } from '../analytics/events'
import { loadFonts, player } from './player'
import { styleFor, selection, mixHash, type Soundtrack } from '../story/styles'

export async function review(
  story: Story,
  source: 'Public profile' | 'Local file' | 'Example data',
  back?: () => void,
  signal?: AbortSignal,
) {
  function measure(event: EventName) {
    if (source === 'Public profile') track(event)
  }
  const root = document.querySelector<HTMLElement>('#review')!
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!
  const save = get<HTMLButtonElement>('save')
  const share = get<HTMLButtonElement>('share')
  const cancel = get<HTMLButtonElement>('cancel')
  const download = get<HTMLAnchorElement>('download')
  const progress = get<HTMLProgressElement>('progress')
  const result = get('result')
  const title = get('review-title')
  const customize = get<HTMLFieldSetElement>('customize')
  const soundtrack = root.querySelector('select')!
  const radios = root.querySelectorAll<HTMLInputElement>('input[name=style]')
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const preview = player(story, listeners.signal)
  const example = source === 'Example data'
  const initial = selection(location.hash)
  let style = initial.style
  let controller: AbortController | undefined
  let fileUrl = ''
  function discard() {
    if (fileUrl) URL.revokeObjectURL(fileUrl)
    fileUrl = ''
    download.removeAttribute('href')
    download.onclick = share.onclick = null
    result.textContent = ''
    save.hidden = save.disabled = false
    progress.hidden = download.hidden = share.hidden = cancel.hidden = true
  }
  function close() {
    listeners.abort()
    controller?.abort()
    discard()
    root.hidden = true
    customize.disabled = false
  }
  function select(song: Soundtrack, remember = true) {
    discard()
    soundtrack.value = song
    const hash = mixHash(style, song)
    if (remember) history.replaceState(null, '', hash)
    if (example) get<HTMLAnchorElement>('make').href = '/' + hash
    for (const input of radios) input.checked = input.value === style.id
    get('transcript').textContent = describe(story, style).transcript
    return preview.select(style, song)
  }
  for (const input of radios)
    input.addEventListener(
      'change',
      () => {
        style = styleFor(input.value)
        select(style.id)?.catch(preview.failed)
      },
      options,
    )
  soundtrack.addEventListener(
    'change',
    () => {
      select(soundtrack.value as Soundtrack)?.catch(preview.failed)
    },
    options,
  )
  signal?.addEventListener('abort', close, { once: true })
  try {
    await select(initial.track, false)
    signal?.throwIfAborted()
  } catch (error) {
    close()
    throw error
  }
  const info = describe(story, style)
  title.textContent = back ? 'Your ' + story.year + ' video' : 'Example video'
  get('origin').textContent = source
  get('dates').textContent = info.dates
  get('summary').textContent = info.total
  root.querySelector('details')!.open = matchMedia('(prefers-reduced-motion: reduce)').matches
  root.hidden = false
  if (back)
    get('edit').addEventListener(
      'click',
      () => {
        close()
        back()
      },
      options,
    )
  window.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) close()
    },
    options,
  )
  cancel.addEventListener('click', () => controller?.abort(), options)
  save.addEventListener(
    'click',
    async () => {
      preview.pause()
      customize.disabled = true
      controller = new AbortController()
      const { signal } = controller
      measure('export_started')
      save.hidden = true
      cancel.hidden = progress.hidden = false
      progress.value = 0
      cancel.focus()
      result.textContent = 'Creating your MP4…'
      try {
        // A dynamic import cannot be aborted. Stop waiting before an old save can start encoding.
        const cancelled = new Promise<never>((_, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason), { once: true })
        })
        const [{ exportMovie }] = await Promise.race([
          Promise.all([import('../export/mp4'), loadFonts(style)]),
          cancelled,
        ])
        const file = await exportMovie(
          story,
          style,
          soundtrack.value as Soundtrack,
          signal,
          (n) => {
            if (!signal.aborted) progress.value = n
          },
        )
        signal.throwIfAborted()
        fileUrl = URL.createObjectURL(file)
        download.href = fileUrl
        download.download = file.name
        download.onclick = () => measure('download_requested')
        measure('export_completed')
        download.hidden = false
        result.textContent = 'Your video is ready.'
        if (navigator.canShare?.({ files: [file] })) {
          share.hidden = false
          share.onclick = async () => {
            try {
              await navigator.share({ files: [file] })
              measure('share_completed')
            } catch (error) {
              if (
                !listeners.signal.aborted &&
                !(error instanceof DOMException && error.name === 'AbortError')
              )
                result.textContent = 'Sharing failed. You can still download the file.'
            }
          }
        }
        download.focus()
      } catch (error) {
        if (listeners.signal.aborted) return
        save.hidden = false
        save.focus()
        if (signal.aborted) {
          measure('export_cancelled')
          result.textContent = 'Export cancelled.'
        } else {
          const unsupported = error instanceof DOMException && error.name === 'NotSupportedError'
          measure(unsupported ? 'export_unsupported' : 'export_failed')
          result.textContent = unsupported
            ? error.message
            : 'Could not save the video. Try again or reload the page.'
        }
      } finally {
        if (!listeners.signal.aborted) {
          cancel.hidden = progress.hidden = true
          customize.disabled = false
        }
      }
    },
    options,
  )
  if (back) title.focus({ preventScroll: true })
  return close
}
