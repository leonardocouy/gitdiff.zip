import { isRecord } from '../calendar/validate'
import { keyPattern, namePattern, validSlug, type Link } from '../story/links'
import { readPublication } from './publication'
import { reply } from './http'

function randomSuffix() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (n) => alphabet[n % alphabet.length],
  ).join('')
}

async function digest(key: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

export async function loadRecap(db: D1Database, slug: string) {
  if (!validSlug(slug)) return null
  const row = await db
    .prepare('SELECT film,revision FROM recaps WHERE slug = ?')
    .bind(slug)
    .first<{ film: string; revision: number }>()
  if (!row) return null
  const cut = readPublication(JSON.parse(row.film))
  return cut && { cut, slug, revision: row.revision }
}

export async function writeRecap(db: D1Database, method: string, input: unknown) {
  const invalid = () => reply({ error: 'invalid' }, 400)
  if (!isRecord(input) || typeof input.key !== 'string' || !keyPattern.test(input.key))
    return invalid()
  const hash = await digest(input.key)
  const cut = method === 'DELETE' ? undefined : readPublication(input.cut)
  if (cut === null) return invalid()
  if (method === 'POST') {
    const { name } = input
    if (typeof name !== 'string' || name.length > 39 || (name && !namePattern.test(name)))
      return invalid()
    const slug = (name.toLowerCase() || 'recap') + '-' + randomSuffix()
    await db
      .prepare('INSERT INTO recaps (slug, edit_hash, film) VALUES (?, ?, ?)')
      .bind(slug, hash, JSON.stringify(cut))
      .run()
    return reply({ slug, revision: 1 }, 201)
  }
  const { slug, revision } = input
  if (
    !validSlug(slug) ||
    typeof revision !== 'number' ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  )
    return invalid()
  const statement =
    method === 'DELETE'
      ? db
          .prepare(
            'DELETE FROM recaps WHERE slug = ? AND edit_hash = ? AND revision = ? RETURNING slug,revision',
          )
          .bind(slug, hash, revision)
      : db
          .prepare(
            'UPDATE recaps SET film = ?, revision = revision + 1, updated_at = unixepoch() WHERE slug = ? AND edit_hash = ? AND revision = ? RETURNING slug,revision',
          )
          .bind(JSON.stringify(cut), slug, hash, revision)
  const updated = await statement.first<Link>()
  return updated ? reply(updated) : reply({ error: 'conflict' }, 409)
}
