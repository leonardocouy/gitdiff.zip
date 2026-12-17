import type { Story } from '../story/compose'
import { duration, frames, fps } from '../story/timeline'
import { audioPath, posterPath, type Style, type Soundtrack } from '../story/styles'

export function loadFonts(style: Style) {
  return Promise.all([
    document.fonts.load('700 60px StoryInter'),
    document.fonts.load('500 32px StoryMono'),
    ...(style.typeface === 'StoryInter'
      ? []
      : [
          document.fonts.load(
            (style.typeface === 'StoryPixel' ? '400' : '700') + ' 60px ' + style.typeface,
          ),
        ]),
  ])
}

export function player(story: Story, signal: AbortSignal) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const canvas = get<HTMLCanvasElement>('film')
  const poster = document.querySelector<HTMLImageElement>('#poster')
  const audio = get<HTMLAudioElement>('mix')
  const listen = get<HTMLButtonElement>('listen')
  const play = get<HTMLButtonElement>('play')
  const sound = get<HTMLButtonElement>('sound')
  const scrub = get<HTMLInputElement>('scrub')
  const result = get('result')
  const options = { signal }
  let style: Style
  let track: Soundtrack
  let time = 0,
    request = 0,
    frame = -1
  let playing = false
  let draw: ((frame: number) => void) | undefined
  let loading: Promise<void> | undefined
  audio.muted = false

  function paint() {
    if (!draw) return
    const next = listen.hidden ? Math.min(frames - 1, Math.floor(time * fps)) : frames - 1
    if (next === frame) return
    draw(next)
    frame = next
    if (poster) poster.hidden = true
    canvas.setAttribute('aria-busy', 'false')
  }
  function prepare() {
    if (loading) return loading
    const ready = Promise.all([import('../story/render'), loadFonts(style)]).then(
      ([{ createRenderer }]) => {
        if (signal.aborted || ready !== loading) return
        draw = createRenderer(canvas, story, style)
        paint()
        if (playing) playReady()
      },
    )
    loading = ready
    return ready
  }
  function updateControls() {
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    sound.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute')
    play.classList.toggle('playing', playing)
    sound.classList.toggle('audible', !audio.muted)
    listen.querySelector('span')!.textContent = audio.muted
      ? 'Play muted'
      : track === 'effects'
        ? 'Play with effects'
        : 'Play with music'
  }
  function position(t: number) {
    time = Math.min(t, duration)
    scrub.value = String(time)
    scrub.setAttribute('aria-valuetext', Math.round(time) + ' of ' + duration + ' seconds')
    paint()
  }
  function pause() {
    playing = false
    cancelAnimationFrame(request)
    audio.pause()
    updateControls()
  }
  function tick() {
    if (!playing) return
    position(audio.ended ? duration : audio.currentTime)
    if (time >= duration) pause()
    else request = requestAnimationFrame(tick)
  }
  function failed(error: unknown) {
    if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return
    pause()
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      listen.hidden = false
      listen.focus({ preventScroll: true })
      return
    }
    if (!draw) loading = undefined
    result.textContent = 'Could not play this preview. Check your connection and reload the page.'
  }
  function playReady() {
    position(time)
    audio.currentTime = time
    void audio.play().catch(failed)
    request = requestAnimationFrame(tick)
  }
  function start() {
    listen.hidden = true
    if (time >= duration - 1 / fps) time = 0
    playing = true
    updateControls()
    if (draw) playReady()
    else {
      canvas.setAttribute('aria-busy', 'true')
      void prepare().catch(failed)
    }
  }
  function toggle() {
    if (playing) pause()
    else start()
  }
  function select(next: Style, song: Soundtrack) {
    const resume = playing
    pause()
    if (next !== style) {
      style = next
      loading = undefined
      if (!poster) canvas.setAttribute('aria-busy', 'true')
      draw = undefined
      frame = -1
      listen.hidden = false
      if (poster) {
        poster.src = posterPath(style.id)
        poster.hidden = false
      }
      position(0)
    }
    track = song
    audio.src = audioPath(track)
    updateControls()
    if (resume) start()
    else if (!poster) return prepare()
  }
  listen.addEventListener(
    'click',
    () => {
      play.focus({ preventScroll: true })
      start()
    },
    options,
  )
  play.addEventListener('click', toggle, options)
  canvas.addEventListener('click', toggle, options)
  poster?.addEventListener('click', toggle, options)
  sound.addEventListener(
    'click',
    () => {
      audio.muted = !audio.muted
      updateControls()
    },
    options,
  )
  scrub.addEventListener(
    'input',
    () => {
      listen.hidden = true
      position(Number(scrub.value))
      if (playing && draw) audio.currentTime = time
      void prepare().catch(failed)
    },
    options,
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause()
    },
    options,
  )
  signal.addEventListener(
    'abort',
    () => {
      pause()
      audio.removeAttribute('src')
      audio.load()
      canvas.width = canvas.height = 0
    },
    { once: true },
  )
  return { select, pause, failed }
}
