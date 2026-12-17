import type { Story } from '../story/compose'
import { describe } from '../story/transcript'
import { track } from '../analytics/track'
import type { EventName } from '../analytics/events'
import { createRenderer } from '../story/draw'
import { duration, frames, fps, soundtrack } from '../story/timeline'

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
  const canvas = get<HTMLCanvasElement>('film')
  const save = get<HTMLButtonElement>('save')
  const share = get<HTMLButtonElement>('share')
  const cancel = get<HTMLButtonElement>('cancel')
  const download = get<HTMLAnchorElement>('download')
  const progress = get<HTMLProgressElement>('progress')
  const result = get('result')
  const audio = get<HTMLAudioElement>('mix')
  const play = get<HTMLButtonElement>('play')
  const sound = get<HTMLButtonElement>('sound')
  const scrub = get<HTMLInputElement>('scrub')
  const title = get('review-title')

  await Promise.all([
    document.fonts.load('700 60px StoryInter'),
    document.fonts.load('32px StoryMono'),
  ])
  signal?.throwIfAborted()
  const draw = createRenderer(canvas, story)
  const info = describe(story)
  title.textContent = back ? 'Your ' + story.year + ' video' : 'Example video'
  get('origin').textContent = source
  get('dates').textContent = info.dates
  get('summary').textContent = info.total
  get('transcript').textContent = info.transcript
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  root.querySelector('details')!.open = reduced
  result.textContent = ''
  root.hidden = false
  save.hidden = false
  save.disabled = false
  progress.hidden = download.hidden = share.hidden = cancel.hidden = true
  audio.src = soundtrack
  audio.muted = true
  let frame = -1
  let playing = false
  let request = 0
  let started = 0
  let controller: AbortController | undefined
  let fileUrl = ''
  const listeners = new AbortController()
  const options = { signal: listeners.signal }

  function seek(time: number) {
    const next = Math.min(frames - 1, Math.floor(time * fps))
    if (frame === next && time !== duration) return
    if (frame !== next) draw(next)
    frame = next
    scrub.value = String(time)
    scrub.setAttribute('aria-valuetext', Math.round(time) + ' of 15 seconds')
  }
  function updateControls() {
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    sound.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute')
    play.classList.toggle('playing', playing)
    sound.classList.toggle('audible', !audio.muted)
  }
  function pause() {
    playing = false
    cancelAnimationFrame(request)
    audio.pause()
    updateControls()
  }
  function tick() {
    const t = Math.min(
      duration,
      audio.muted ? (performance.now() - started) / 1000 : audio.currentTime,
    )
    seek(t)
    if (t >= duration || (!audio.muted && audio.ended)) pause()
    else request = requestAnimationFrame(tick)
  }
  function syncSound() {
    started = performance.now() - (frame / fps) * 1000
    if (audio.muted) {
      audio.pause()
      return
    }
    audio.currentTime = frame / fps
    if (playing)
      void audio.play().catch(() => {
        if (playing && !audio.muted) {
          audio.muted = true
          started = performance.now() - (frame / fps) * 1000
          updateControls()
          result.textContent = 'Sound could not play. The preview is muted.'
        }
      })
  }
  function start() {
    if (frame === frames - 1) seek(0)
    playing = true
    updateControls()
    syncSound()
    request = requestAnimationFrame(tick)
  }
  function toggle() {
    if (playing) pause()
    else start()
  }
  play.onclick = toggle
  canvas.onclick = toggle
  sound.onclick = () => {
    audio.muted = !audio.muted
    syncSound()
    updateControls()
  }
  scrub.oninput = () => {
    seek(Number(scrub.value))
    syncSound()
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    options,
  )
  function close() {
    pause()
    listeners.abort()
    controller?.abort()
    if (fileUrl) URL.revokeObjectURL(fileUrl)
    download.removeAttribute('href')
    download.onclick = null
    if (back) get('edit').onclick = null
    audio.removeAttribute('src')
    audio.load()
    root.hidden = true
    canvas.width = 0
    canvas.height = 0
    share.onclick =
      save.onclick =
      cancel.onclick =
      play.onclick =
      canvas.onclick =
      sound.onclick =
      scrub.oninput =
        null
  }
  if (back)
    get('edit').onclick = () => {
      close()
      back()
    }
  window.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) close()
    },
    options,
  )
  cancel.onclick = () => controller?.abort()
  save.onclick = async () => {
    pause()
    controller = new AbortController()
    const { signal } = controller
    measure('export_started')
    save.hidden = true
    cancel.hidden = progress.hidden = false
    progress.value = 0
    cancel.focus()
    result.textContent = 'Creating your MP4…'
    try {
      const { exportMovie } = await import('../export/mp4')
      const file = await exportMovie(story, signal, (n) => {
        if (!signal.aborted) progress.value = n
      })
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
          : 'Could not save the video. Close other apps and try again.'
      }
    } finally {
      if (!listeners.signal.aborted) cancel.hidden = progress.hidden = true
    }
  }
  seek(0)
  updateControls()
  if (back) title.focus({ preventScroll: true })
  if (!reduced) start()
  return close
}
