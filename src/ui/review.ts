import type { Story } from '../story/compose'
import { countLabel } from '../story/compose'
import { createRenderer } from '../story/draw'
import { duration, frames, fps, soundtrack } from '../story/timeline'

export async function review(story: Story, back?: () => void) {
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
  const draw = createRenderer(canvas, story)
  const { summary, days, run, runRange } = story
  const total = countLabel(summary.total, 'GitHub contribution')
  const runText =
    story.focus === 'streak'
      ? countLabel(run.length, 'day') +
        ' in a row, ' +
        runRange +
        '. ' +
        (story.ongoing ? 'Still going.' : 'My longest streak.')
      : story.focus === 'busiest'
        ? 'My busiest day was ' + runRange + '.'
        : 'Every streak starts with one.'
  const highlight = story.highlights.map((group) => group.title).join(' and ')
  const summaryText = story.daysLabel + ' out of ' + days.length + ' ' + story.period + '.'
  title.textContent = back ? 'Your ' + story.year + ' video' : 'Example video'
  get('summary').textContent = story.dateRange + ', ' + story.year + ' · ' + total
  get('transcript').textContent = [
    'One green square. One day I worked on software.',
    summaryText,
    story.highlightLabel + ' ' + highlight + '.',
    runText,
    total + '.',
    story.focus === 'first' ? 'Just getting started.' : 'What a year.',
  ].join(' ')
  result.textContent = ''
  root.hidden = false
  save.hidden = false
  save.disabled = false
  progress.hidden = download.hidden = share.hidden = cancel.hidden = true
  audio.src = soundtrack
  audio.muted = true
  let frame = 0
  let playing = false
  let request = 0
  let started = 0
  let controller: AbortController | undefined
  let fileUrl = ''
  const listeners = new AbortController()
  const options = { signal: listeners.signal }

  function seek(time: number) {
    frame = Math.min(frames - 1, Math.floor(time * fps))
    draw(frame)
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
    save.hidden = true
    cancel.hidden = progress.hidden = false
    progress.value = 0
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
      download.hidden = false
      result.textContent = 'Your video is ready.'
      if (navigator.canShare?.({ files: [file] })) {
        share.hidden = false
        share.onclick = async () => {
          try {
            await navigator.share({ files: [file] })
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
      if (signal.aborted) result.textContent = 'Export cancelled.'
      else {
        const unsupported = error instanceof Error && error.message.startsWith('This browser')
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
  if (back) title.focus()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start()
  return close
}
