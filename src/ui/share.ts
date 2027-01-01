import { brandCard } from '../story/brand'
import { countLabel } from '../story/compose'
import type { Film } from '../story/film'
import { publishable } from '../story/publication'
import { songs } from '../story/songs'
import { namePattern, validSlug, type Link, type Edit } from '../story/links'
import { isRecord } from '../calendar/validate'
import { RequestError, retryMessage } from './direct'
import { forget, remember } from './library'

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const dialog = get<HTMLDialogElement>('sharing')
const status = get('share-status')
const form = get<HTMLFormElement>('confirm-link')
const name = get<HTMLInputElement>('link-name')
const url = get<HTMLInputElement>('link-url')
const manage = get<HTMLDetailsElement>('manage-link')
const secret = get<HTMLInputElement>('manual-edit')

async function save(method: 'POST' | 'PUT' | 'DELETE', data: object): Promise<Link> {
  const response = await fetch('/api/recaps', {
    method,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(16_000),
  })
  if (response.status === 429)
    throw new RequestError(retryMessage(response.headers.get('Retry-After')))
  if (response.status === 409)
    throw new RequestError('This edit link is out of date. Reopen the public video and try again.')
  if (!response.ok) throw new RequestError('Couldn’t save the change. Try again.')
  const result: unknown = await response.json()
  if (!isRecord(result) || !validSlug(result.slug) || typeof result.revision !== 'number')
    throw new Error('Invalid response.')
  return { slug: result.slug, revision: result.revision }
}

async function copy(field: HTMLInputElement, text: string, success: string) {
  try {
    await navigator.clipboard.writeText(text)
    status.textContent = success
  } catch {
    field.hidden = false
    field.value = text
    field.select()
    status.textContent = 'Copy the selected link.'
  }
}

function preview(film: Film) {
  const canvas = get<HTMLCanvasElement>('link-card')
  brandCard(canvas.getContext('2d')!, film.story, 'activity', 'wide')
  get('share-name').textContent = film.title
  get('share-stats').textContent =
    film.story.year + ' · ' + countLabel(film.story.summary.total, 'contribution')
  get('share-song').textContent =
    songs.find((s) => s.id === film.song)!.track + ' · ' + countLabel(film.scenes.length, 'scene')
}

type Sharing = {
  film: Film
  scene: number
  name: string
  link?: Link
  live?: Film
  edit?: Edit
  change: (edit?: Edit) => void
}

export function share({ film, scene, name: initialName, link, live, edit, change }: Sharing) {
  const submit = get<HTMLButtonElement>('confirm-publish')
  const close = get<HTMLButtonElement>('dismiss-share')
  const cancel = get('keep-current')
  const confirm = get('remove-confirm')
  const remove = get<HTMLButtonElement>('remove')
  const device = get('device-share')
  const liveLink = get('live-link')
  const title = get('share-title')
  let busy = false
  async function commit(action: () => Promise<void>) {
    if (busy) return
    busy = close.disabled = remove.disabled = submit.disabled = true
    status.textContent = 'Saving…'
    try {
      await action()
    } catch (error) {
      status.textContent =
        error instanceof RequestError ? error.message : 'Check your connection and try again.'
    } finally {
      busy = close.disabled = remove.disabled = submit.disabled = false
    }
  }

  function showLink(shared: Link, cut: Film, owner?: Edit) {
    const href = location.origin + '/' + shared.slug
    const label =
      cut.title +
      ' · ' +
      countLabel(cut.story.summary.total, 'GitHub contribution') +
      ' in ' +
      cut.story.year
    preview(cut)
    title.textContent = 'Share link'
    form.hidden = true
    liveLink.hidden = false
    const from = get<HTMLInputElement>('share-scene')
    get('share-from').hidden = scene === 0 || film !== cut
    get('share-from').querySelector('span')!.textContent =
      'Start at scene ' + (scene + 1) + ' · ' + film.scenes[scene]!.label
    from.checked = false
    get('copy-link').onclick = () => copy(url, url.value, 'Public link copied.')
    device.hidden = typeof navigator.share !== 'function'
    device.onclick = async () => {
      try {
        await navigator.share({ title: label, url: url.value })
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError'))
          status.textContent = 'Couldn’t open sharing. Copy the link instead.'
      }
    }
    function targets() {
      url.value = from.checked ? href + '#scene=' + (scene + 1) : href
      const target = encodeURIComponent(url.value)
      get<HTMLAnchorElement>('post-x').href =
        'https://twitter.com/intent/tweet?text=' + encodeURIComponent(label) + '&url=' + target
      get<HTMLAnchorElement>('post-in').href =
        'https://www.linkedin.com/sharing/share-offsite/?url=' + target
      get<HTMLAnchorElement>('post-wa').href =
        'https://wa.me/?text=' + encodeURIComponent(label + ' ' + url.value)
      const open = get<HTMLAnchorElement>('open-link')
      open.href = url.value
      open.hidden = location.pathname === '/' + shared.slug
    }
    from.onchange = () => {
      status.textContent = ''
      targets()
    }
    targets()
    manage.hidden = !owner
    if (owner) {
      const stored = remember(owner)
      manage.ontoggle = () => {
        if (manage.open && dialog.open) manage.scrollIntoView({ block: 'nearest' })
      }
      manage.open = !stored
      get('key-info').textContent =
        (stored
          ? 'This browser remembers your edit link.'
          : 'Save your edit link now. This browser blocks storage.') +
        ' Anyone with that private link can replace or remove the video.'
      get('copy-edit').onclick = () =>
        copy(secret, href + '#edit=' + owner.key, 'Private edit link copied. Keep it safe.')
      const replace = get<HTMLAnchorElement>('replace-data')
      replace.href = '/#update=' + shared.slug + '&v=' + shared.revision
      replace.target = '_blank'
      replace.rel = 'noopener noreferrer'
      replace.hidden = !stored
      get('unpublish').onclick = () => {
        confirm.hidden = false
        get('unpublish').hidden = true
        get('keep').focus()
        confirm.scrollIntoView({ block: 'nearest' })
      }
      get('keep').onclick = () => {
        confirm.hidden = true
        get('unpublish').hidden = false
        get('unpublish').focus()
      }
      remove.onclick = () =>
        commit(async () => {
          await save('DELETE', owner)
          forget(owner.slug)
          dialog.close()
          change()
        })
    }
    get('copy-link').focus()
  }

  dialog.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  dialog.onclick = (e) => {
    if (!busy && e.target === dialog && !dialog.matches(':hover')) dialog.close()
  }
  close.onclick = () => dialog.close()
  dialog.onclose = () => {
    secret.value = ''
    secret.hidden = true
    form.onsubmit = null
    for (const id of [
      'copy-edit',
      'keep-current',
      'copy-link',
      'device-share',
      'remove',
      'keep',
      'unpublish',
    ])
      get(id).onclick = null
    manage.ontoggle = null
    get('share-scene').onchange = null
    dialog.onclick = dialog.oncancel = dialog.onclose = close.onclick = null
  }
  status.textContent = ''
  get('unpublish').hidden = false
  confirm.hidden = true
  preview(film)
  if (link && live === film) {
    showLink(link, film, edit)
  } else {
    title.textContent = edit ? 'Update video' : 'Share video'
    form.hidden = false
    liveLink.hidden = true
    get('name-field').hidden = !!edit
    name.value = edit ? '' : initialName
    const note = get('replace-note')
    note.hidden = !edit
    note.textContent = edit
      ? 'Replace the video at /' + edit.slug + '? The link will stay the same.'
      : ''
    submit.textContent = edit ? 'Replace published video' : 'Publish link'
    cancel.hidden = !link || !live
    cancel.onclick = () => {
      if (link && live && !busy) showLink(link, live, edit)
    }
    form.onsubmit = (event) => {
      event.preventDefault()
      const handle = name.value.trim()
      if (handle && !namePattern.test(handle)) {
        status.textContent = 'Use letters, numbers and single hyphens.'
        name.focus()
        return
      }
      void commit(async () => {
        const key = edit?.key ?? crypto.randomUUID()
        const cut = publishable(film)
        const shared = edit
          ? await save('PUT', { ...edit, cut })
          : await save('POST', { key, name: handle, cut })
        const owner = { ...shared, key }
        change(owner)
        showLink(shared, film, owner)
        status.textContent = edit
          ? 'Video updated. Your link is unchanged.'
          : 'Your video is public.'
      })
    }
  }
  dialog.showModal()
}
