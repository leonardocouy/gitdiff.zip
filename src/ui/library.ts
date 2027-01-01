import { keyPattern, validSlug, type Edit, type Link } from '../story/links'

const prefix = 'gitdiff:edit:'

export function remember({ slug, key }: Edit) {
  try {
    localStorage.setItem(prefix + slug, key)
    return true
  } catch {
    return false
  }
}

export function forget(slug: string) {
  try {
    localStorage.removeItem(prefix + slug)
  } catch {
    // The video is already removed even if the browser blocks storage.
  }
}

export function editFor({ slug, revision }: Link): Edit | undefined {
  if (!validSlug(slug) || !Number.isSafeInteger(revision) || revision < 1) return
  const fragment = new URLSearchParams(location.hash.slice(1))
  const key = fragment.get('edit')
  if (key !== null) history.replaceState(null, '', location.pathname)
  try {
    const saved = localStorage.getItem(prefix + slug)
    if (saved && keyPattern.test(saved)) return { slug, revision, key: saved }
  } catch {
    // An edit link also works when the browser blocks storage.
  }
  if (key && keyPattern.test(key)) {
    const edit = { slug, revision, key }
    remember(edit)
    return edit
  }
}

export function listLinks() {
  const list = document.querySelector<HTMLDetailsElement>('#my-links')!
  const links = list.querySelector('ul')!
  links.replaceChildren()
  try {
    for (const key of Object.keys(localStorage)) {
      const slug = key.slice(prefix.length)
      if (!key.startsWith(prefix) || !validSlug(slug)) continue
      const item = document.createElement('li')
      const url = document.createElement('a')
      url.href = '/' + slug
      url.textContent = slug
      item.appendChild(url)
      links.appendChild(item)
    }
  } catch {
    list.hidden = true
    return
  }
  list.hidden = !links.children.length
}
