import { compose } from '../story/compose'
import { prepareFilm } from '../story/film'
import { draft, type Cut } from '../story/recut'
import { songs } from '../story/songs'
import type { Link, Edit } from '../story/links'
import { chooseCut, RequestError, type lookup } from './direct'
import { review, type Source } from './review'
import { share } from './share'

type Workspace = {
  source: Source
  signal: AbortSignal
  name: string
  link?: Link
  edit?: Edit
  onChange?: (edit?: Edit) => void
  back?: (refocus?: boolean) => void
  refresh?: () => ReturnType<typeof lookup>
}

export async function studio(
  initial: Cut,
  { source, back, signal, name, link, edit, refresh, onChange }: Workspace,
) {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const tools = get('studio')
  const cuts = get('cuts')
  const status = get('director-status')
  const publish = get<HTMLButtonElement>('publish')
  const another = get<HTMLButtonElement>('recut')
  const reload = get<HTMLButtonElement>('refresh')
  const shared = source === 'Shared video'
  const viewer = shared && !edit
  let live = shared ? initial.film : undefined
  let current = initial
  const versions = [initial]
  let preview = await review(initial.film, source, back, signal)

  function update() {
    publish.querySelector('span')!.textContent =
      live === current.film ? 'Share link' : edit ? 'Update link' : 'Share video'
    cuts.hidden = versions.length === 1
    cuts.replaceChildren()
    if (cuts.hidden) return
    for (const [i, cut] of versions.entries()) {
      const button = document.createElement('button')
      button.type = 'button'
      const label = document.createElement('span')
      label.textContent =
        (cut.film === live ? 'Published' : 'Cut ' + (i + 1)) + ' · ' + cut.film.scenes.at(-3)!.label
      const title = document.createElement('strong')
      title.textContent = cut.film.title
      const track = document.createElement('span')
      track.textContent = songs.find((s) => s.id === cut.film.song)!.track
      button.replaceChildren(label, title, track)
      button.setAttribute('aria-pressed', String(cut === current))
      button.onclick = () => select(cut)
      cuts.appendChild(button)
    }
  }

  async function select(cut: Cut) {
    if (current === cut || signal.aborted) return
    preview.close()
    current = cut
    preview = await review(cut.film, source, back, signal)
    update()
    cuts.inert = false
    const selected = cuts.querySelector<HTMLButtonElement>('[aria-pressed=true]')!
    selected.focus({ preventScroll: true })
    selected.scrollIntoView({ block: 'nearest' })
    get('film').scrollIntoView({ block: 'nearest' })
  }

  async function create(fresh = false) {
    preview.pause()
    another.disabled = publish.disabled = cuts.inert = true
    if (reload) reload.disabled = true
    status.textContent = fresh ? 'Checking for new activity…' : 'AI is choosing a new cut…'
    try {
      let next: Cut
      if (fresh && refresh) {
        const data = await refresh()
        const input = prepareFilm(compose(data.days), data)
        status.textContent = 'AI is choosing highlights and music…'
        next = draft(input, await chooseCut(input.brief, signal))
      } else {
        next = current.apply(await chooseCut(current.next, signal))
      }
      if (signal.aborted) return
      versions.push(next)
      await select(next)
      status.textContent = live || edit ? 'Private preview. Your public link hasn’t changed.' : ''
    } catch (error) {
      if (signal.aborted) return
      status.textContent =
        error instanceof RequestError ? error.message : 'Couldn’t create another cut. Try again.'
    } finally {
      if (!signal.aborted) {
        another.disabled = publish.disabled = cuts.inert = false
        if (reload) reload.disabled = false
      }
    }
  }

  another.disabled = publish.disabled = cuts.inert = false
  if (reload) reload.disabled = false
  tools.hidden = false
  another.hidden = !!viewer
  get('make').hidden = !viewer
  if (shared) {
    const goToScene = () => {
      const scene = Number(new URLSearchParams(location.hash.slice(1)).get('scene'))
      if (Number.isInteger(scene) && scene > 0 && scene <= current.film.scenes.length)
        preview.jump(scene - 1)
    }
    goToScene()
    window.addEventListener('hashchange', goToScene, { signal })
  }
  status.textContent = ''
  update()
  another.onclick = () => create()
  if (reload) {
    reload.hidden = !refresh
    reload.onclick = () => create(true)
  }
  publish.onclick = () => {
    preview.pause()
    share({
      film: current.film,
      scene: preview.scene(),
      link,
      live,
      edit,
      name,
      change(owner) {
        edit = owner
        link = owner
        onChange?.(owner)
        live = owner ? current.film : undefined
        if (shared && !owner) {
          location.replace('/')
          return
        }
        status.textContent = owner ? '' : 'The video is private again.'
        update()
      },
    })
  }
  signal.addEventListener(
    'abort',
    () => {
      tools.hidden = true
      another.onclick = publish.onclick = null
      if (reload) reload.onclick = null
      cuts.replaceChildren()
    },
    { once: true },
  )
}
