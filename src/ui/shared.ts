import { replay, type Publication } from '../story/publication'
import { recut } from '../story/recut'
import { validSlug, type Link } from '../story/links'
import { editFor, forget } from './library'
import { studio } from './studio'

const data = document.getElementById('published-film')
if (data) {
  const { cut, revision, slug } = JSON.parse(data.textContent!) as Link & { cut: Publication }
  const link = { slug, revision }
  const edit = editFor(link)
  const lifetime = new AbortController()
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) lifetime.abort()
  })
  void studio(recut(replay(cut)), {
    source: 'Shared video',
    name: '',
    signal: lifetime.signal,
    link,
    edit,
  }).catch(() => {
    document.getElementById('review')!.hidden = false
    document.getElementById('result')!.textContent =
      'The video didn’t load. Read the transcript below or reload the page.'
  })
} else {
  const slug = location.pathname.slice(1)
  if (validSlug(slug)) {
    history.replaceState(null, '', location.pathname)
    forget(slug)
  }
}
