import type { Film } from '../story/film'
import { songs } from '../story/songs'
import { format } from '../story/angles'
import { describe } from '../story/transcript'
import { track } from '../analytics/track'
import type { EventName } from '../analytics/events'
import { player } from './player'
import { downloads } from './exports'

export type Source =
  | 'Public profile'
  | 'Local file'
  | 'Example data'
  | 'GitHub CLI'
  | 'Shared video'

export async function review(
  film: Film,
  source: Source,
  back?: (refocus?: boolean) => void,
  signal?: AbortSignal,
) {
  function measure(event: EventName) {
    if (source === 'Public profile') track(event)
  }
  const root = document.querySelector<HTMLElement>('#review')!
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!
  const title = get('review-title')
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const info = describe(film)
  const song = songs.find((s) => s.id === film.song)!
  const transcript = get('transcript')
  const links = info.lines.map((line, i) => {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = String(i + 1).padStart(2, '0') + '  ' + film.scenes[i]!.label
    button.setAttribute('aria-label', 'Scene ' + button.textContent)
    button.addEventListener(
      'click',
      () => {
        preview.jump(i)
        get('play').focus({ preventScroll: true })
        get('film').scrollIntoView({ block: 'center' })
      },
      options,
    )
    item.appendChild(button)
    item.appendChild(document.createTextNode(' ' + line))
    return item
  })
  transcript.replaceChildren(...links)
  const preview = player(film, listeners.signal, (index) => {
    for (const [i, item] of links.entries()) {
      if (i === index) item.firstElementChild!.setAttribute('aria-current', 'step')
      else item.firstElementChild!.removeAttribute('aria-current')
    }
    updateFiles(index)
  })
  const updateFiles = downloads(film, listeners.signal, preview, measure)
  function close() {
    signal?.removeEventListener('abort', close)
    listeners.abort()
    root.hidden = true
  }
  signal?.addEventListener('abort', close, { once: true })
  try {
    await preview.load()
    signal?.throwIfAborted()
  } catch (error) {
    close()
    throw error
  }

  get('score').textContent = song.track + ' · ' + song.genre
  get('runtime').textContent = info.runtime
  get('evidence').textContent = film.evidence
  const comparison = get('comparison')
  comparison.hidden = !film.comparison
  const table = comparison.querySelector('table')!
  table.tBodies[0]!.replaceChildren()
  if (film.comparison) {
    const { previous, year, rows } = film.comparison
    table.setAttribute('aria-label', previous + ' compared with ' + year)
    const headers = table.tHead!.rows[0]!.cells
    headers[1]!.textContent = previous
    headers[2]!.textContent = year
    for (const { label, before, count } of rows) {
      const row = table.tBodies[0]!.insertRow()
      const header = document.createElement('th')
      header.scope = 'row'
      header.textContent = label
      row.appendChild(header)
      row.insertCell().textContent = format(before)
      row.insertCell().textContent = format(count)
    }
  }
  title.textContent =
    source === 'Shared video'
      ? film.title
      : back
        ? 'Your ' + film.story.year + ' video'
        : 'Example video'
  get('origin').textContent = source
  get('dates').textContent = info.dates
  get('summary').textContent = info.total
  get<HTMLDetailsElement>('explain').open = false
  get<HTMLDetailsElement>('script').open = matchMedia('(prefers-reduced-motion: reduce)').matches
  root.hidden = false
  if (back) {
    const refocus = get('refocus')
    refocus.hidden = source === 'Public profile'
    refocus.addEventListener(
      'click',
      () => {
        close()
        back(true)
      },
      options,
    )
    get('edit').addEventListener(
      'click',
      () => {
        close()
        back()
      },
      options,
    )
  }
  window.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) close()
    },
    options,
  )
  if (back) title.focus({ preventScroll: true })
  return { close, pause: preview.pause, jump: preview.jump, scene: preview.scene }
}
