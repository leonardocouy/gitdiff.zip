import { families, type Period } from '../../src/calendar/evidence'
import { isRecord, type Range } from '../../src/calendar/validate'
import { familiesFor, repairKind } from './count'
import { cursor, walkSearch, type SearchReader } from './search'

export type Reader = SearchReader & {
  moreFiles: (id: string, after: string) => Promise<unknown>
}

async function filesFor(reader: Reader, id: string, first: unknown) {
  if (!isRecord(first) || !Number.isSafeInteger(first.totalCount)) return null
  const files: { path: string; changeType: string }[] = []
  const changes = new Set<string>()
  let page: unknown = first
  while (isRecord(page) && page.totalCount === first.totalCount && Array.isArray(page.nodes)) {
    for (const node of page.nodes) {
      if (!isRecord(node) || typeof node.path !== 'string' || typeof node.changeType !== 'string')
        return null
      const key = node.changeType + '\0' + node.path
      if (changes.has(key)) return null
      changes.add(key)
      files.push({ path: node.path, changeType: node.changeType })
    }
    const next = cursor(page.pageInfo)
    if (next === null) return files.length === first.totalCount ? files : null
    if (!next || !page.nodes.length || files.length === first.totalCount) return null
    page = await reader.moreFiles(id, next)
  }
  return null
}

export async function scan(range: Range, reader: Reader) {
  const period: Period = {
    from: range.start,
    through: range.end,
    matched: 0,
    excludedAuthors: 0,
    merged: 0,
    projects: 0,
    fix: 0,
    hotfix: 0,
    searchComplete: false,
    filesComplete: true,
    repairWeekdays: [0, 0, 0, 0, 0, 0, 0],
    files: Object.fromEntries(families.map((f) => [f, 0])),
    duets: [],
  }
  const projects = new Set<string>()
  const result = await walkSearch(range, reader, async (node, viewer, span) => {
    if (typeof node.mergedAt !== 'string' || !isRecord(node.author)) return false
    const date = new Date(node.mergedAt)
    if (!Number.isFinite(date.getTime())) return false
    const merged = date.toISOString().slice(0, 10)
    if (merged < span.start || merged > span.end) return false
    const { author, repository, title } = node
    if (
      author.__typename === 'Bot' ||
      (author.__typename === 'User' && typeof author.id === 'string' && author.id !== viewer)
    ) {
      period.excludedAuthors++
      return true
    }
    if (
      author.__typename !== 'User' ||
      author.id !== viewer ||
      typeof title !== 'string' ||
      !isRecord(repository) ||
      typeof repository.id !== 'string'
    )
      return false
    projects.add(repository.id)
    period.merged++
    const kind = repairKind(title)
    if (kind) {
      period[kind]++
      period.repairWeekdays[date.getUTCDay()]!++
    }
    if (!period.filesComplete) return true
    const primary = repository.primaryLanguage
    const files = await filesFor(reader, node.id, node.files)
    if (!files || (primary !== null && (!isRecord(primary) || typeof primary.name !== 'string'))) {
      period.filesComplete = false
      return true
    }
    const hits = familiesFor(files, isRecord(primary) ? String(primary.name) : null)
    for (const [i, a] of families.entries()) {
      if (!hits.has(a)) continue
      period.files[a] = (period.files[a] ?? 0) + 1
      for (const b of families.slice(i + 1)) {
        if (!hits.has(b)) continue
        const pair = period.duets.find((d) => d.a === a && d.b === b)
        if (pair) pair.hits++
        else period.duets.push({ a, b, hits: 1 })
      }
    }
    return true
  })
  period.matched = result.matched
  period.searchComplete = result.complete
  period.filesComplete = period.filesComplete && period.searchComplete
  period.projects = projects.size
  return period
}
