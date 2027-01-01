import { loadMarks } from '../story/brand'
import type { Film } from '../story/film'
import { fps, sceneFrames, movieRange, stillFrame } from '../story/timeline'
import { audioPath } from '../story/songs'

export function loadFonts() {
  return Promise.all([
    loadMarks(),
    document.fonts.load('900 60px "Inter Tight"'),
    document.fonts.load('500 32px "IBM Plex Mono"'),
  ])
}

export function player(film: Film, signal: AbortSignal, onScene: (index: number) => void) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const canvas = get<HTMLCanvasElement>('film')
  const movie = canvas.parentElement!
  const poster = document.querySelector<HTMLImageElement>('#poster')
  const audio = get<HTMLAudioElement>('mix')
  const listen = get<HTMLButtonElement>('listen')
  const play = get<HTMLButtonElement>('play')
  const sound = get<HTMLButtonElement>('sound')
  const previous = get<HTMLButtonElement>('previous')
  const next = get<HTMLButtonElement>('next')
  const scrub = get<HTMLInputElement>('scrub')
  const result = get('result')
  const options = { signal }
  const { scenes } = film
  const { frames } = movieRange(scenes.length)
  const duration = frames / fps
  const segments = scenes.map(() => document.createElement('span'))
  let time = 0,
    request = 0,
    frame = -1,
    current = -1
  let playing = false
  let still = true
  let draw: ((frame: number) => void) | undefined
  let loading: Promise<void> | undefined
  let mix: Promise<ArrayBuffer> | undefined
  let track: string | undefined
  let starting = false

  function loadMix() {
    mix ??= fetch(audioPath(film.song), { signal })
      .then((response) => {
        if (!response.ok) throw new Error('The sound mix could not load.')
        return response.arrayBuffer()
      })
      .catch((error) => {
        mix = undefined
        throw error
      })
    return mix
  }

  function paint() {
    if (!draw) return
    // Paused chapter jumps show the settled artwork. Play starts on its first beat.
    const n = still
      ? current * sceneFrames + stillFrame
      : Math.min(frames - 1, Math.floor(time * fps + 1e-7))
    if (n === frame) return
    draw(n)
    frame = n
    if (poster) poster.hidden = true
    canvas.setAttribute('aria-busy', 'false')
  }
  function prepare() {
    if (loading) return loading
    const ready = Promise.all([import('../story/render'), loadFonts()]).then(
      ([{ createRenderer }]) => {
        if (signal.aborted || ready !== loading) return
        draw = createRenderer(canvas, film)
        paint()
      },
    )
    loading = ready
    return ready
  }
  function updateControls() {
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    sound.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute')
    play.classList.toggle('playing', playing)
    movie.classList.toggle('playing', playing)
    sound.classList.toggle('audible', !audio.muted)
    listen.querySelector('span')!.textContent = audio.muted ? 'Play muted' : 'Play with music'
  }
  function position(t: number) {
    time = Math.min(t, duration)
    const n = Math.min(frames - 1, Math.floor(time * fps + 1e-7))
    const index = Math.floor(n / sceneFrames)
    if (current !== index) {
      current = index
      const label = scenes[index]!.label
      get('counter').textContent = index + 1 + '/' + scenes.length
      get('scene-label').textContent = label
      get('scene-position').textContent = `Scene ${index + 1} of ${scenes.length}. ${label}.`
      previous.disabled = index === 0
      const last = index === scenes.length - 1
      next.classList.toggle('replay', last)
      next.setAttribute('aria-label', last ? 'Replay from start' : 'Next scene')
      for (const [i, segment] of segments.entries()) {
        segment.classList.toggle('past', i < index)
        segment.classList.toggle('now', i === index)
      }
      onScene(index)
    }
    const progress = Math.min(1, ((n % sceneFrames) + 1) / sceneFrames)
    segments[index]!.style.setProperty('--elapsed', String(progress))
    scrub.value = String(time)
    scrub.setAttribute(
      'aria-valuetext',
      Math.round(time) + ' of ' + Math.round(duration) + ' seconds',
    )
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
    if (audio.readyState && !audio.seeking) position(audio.ended ? duration : audio.currentTime)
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
    canvas.setAttribute('aria-busy', 'false')
    result.textContent = 'The video didn’t play. Check your connection and try again.'
  }
  function playReady() {
    position(time)
    audio.currentTime = time
    void audio.play().catch(failed)
    request = requestAnimationFrame(tick)
  }
  async function start() {
    result.textContent = ''
    still = false
    listen.hidden = true
    if (time >= duration - 1 / fps) time = 0
    playing = true
    updateControls()
    if (starting) return
    if (!track) {
      starting = true
      if (!draw) canvas.setAttribute('aria-busy', 'true')
      try {
        const [, bytes] = await Promise.all([prepare(), loadMix()])
        if (signal.aborted) return
        // A server can return the entire track without byte ranges. A local URL stays seekable.
        track = URL.createObjectURL(new Blob([bytes], { type: 'audio/mp4' }))
        audio.src = track
      } catch (error) {
        failed(error)
        return
      } finally {
        starting = false
      }
    }
    if (playing) playReady()
  }
  function seek(n: number, preview: boolean) {
    still = preview && !playing
    listen.hidden = true
    position(n / fps)
    if (playing && track) audio.currentTime = time
    if (!draw) void prepare().catch(failed)
  }
  function jump(index: number) {
    if (index < 0 || index >= scenes.length) return
    seek(index * sceneFrames, true)
  }
  function advance() {
    if (current === scenes.length - 1) {
      jump(0)
      if (!playing) start()
    } else jump(current + 1)
  }
  function toggle() {
    if (playing) pause()
    else start()
  }
  function load() {
    movie.inert = false
    audio.muted = false
    listen.hidden = false
    scrub.max = String(duration)
    get('segments').replaceChildren(...segments)
    position(0)
    updateControls()
    if (!poster) {
      canvas.setAttribute('aria-busy', 'true')
      return prepare()
    }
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
  previous.addEventListener('click', () => jump(current - 1), options)
  next.addEventListener('click', advance, options)
  sound.addEventListener(
    'click',
    () => {
      audio.muted = !audio.muted
      updateControls()
    },
    options,
  )
  scrub.addEventListener('input', () => seek(Math.round(Number(scrub.value) * fps), false), options)
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        movie.inert ||
        document.querySelector('dialog[open]') ||
        get('review').hidden ||
        event.target === scrub ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey
      )
        return
      if (event.key === 'ArrowRight') advance()
      else if (event.key === 'ArrowLeft') jump(current - 1)
      else return
      event.preventDefault()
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
      if (track) URL.revokeObjectURL(track)
      canvas.width = canvas.height = 0
    },
    { once: true },
  )
  async function snapshot(index: number) {
    pause()
    if (!draw) await prepare()
    if (signal.aborted || current !== index) return
    jump(index)
    return canvas
  }
  return { load, pause, jump, snapshot, loadMix, scene: () => current }
}
