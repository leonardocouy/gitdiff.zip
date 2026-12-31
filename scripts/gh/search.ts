import { isRecord, type Range } from '../../src/calendar/validate'

export type SearchReader = {
  count: (range: Range) => Promise<number>
  page: (range: Range, after: string | null) => Promise<unknown>
}

export function split({ start, end }: Range): [Range, Range] | null {
  if (start === end) return null
  const day = 86_400_000
  const middle = Math.floor((Date.parse(end) - Date.parse(start)) / day / 2)
  const date = (n: number) => new Date(Date.parse(start) + day * n).toISOString().slice(0, 10)
  return [
    { start, end: date(middle) },
    { start: date(middle + 1), end },
  ]
}

export function cursor(info: unknown) {
  if (!isRecord(info)) return false
  if (info.hasNextPage === false) return null
  return info.hasNextPage === true && typeof info.endCursor === 'string' && info.endCursor
    ? info.endCursor
    : false
}

export async function walkSearch(
  range: Range,
  reader: SearchReader,
  include: (
    node: Record<string, unknown> & { id: string },
    viewer: string,
    span: Range,
  ) => Promise<boolean>,
) {
  const matched = await reader.count(range)
  const changes = new Set<string>()
  let viewer: string | undefined
  async function collect(span: Range, expected: number): Promise<boolean> {
    if (!expected) return true
    if (expected > 1000) {
      const parts = split(span)
      if (!parts) return false
      const a = await reader.count(parts[0]),
        b = await reader.count(parts[1])
      return a + b === expected && (await collect(parts[0], a)) && (await collect(parts[1], b))
    }
    const start = changes.size
    let after: string | null = null
    do {
      const result = await reader.page(span, after)
      if (
        !isRecord(result) ||
        !isRecord(result.viewer) ||
        typeof result.viewer.id !== 'string' ||
        !result.viewer.id
      )
        return false
      viewer ??= result.viewer.id
      const page = result.search
      if (
        viewer !== result.viewer.id ||
        !isRecord(page) ||
        page.issueCount !== expected ||
        !Array.isArray(page.nodes) ||
        !page.nodes.length
      )
        return false
      if (changes.size - start + page.nodes.length > expected) return false
      for (const node of page.nodes) {
        if (!isRecord(node) || typeof node.id !== 'string' || !node.id || changes.has(node.id))
          return false
        changes.add(node.id)
        if (!(await include({ ...node, id: node.id }, viewer, span))) return false
      }
      const next = cursor(page.pageInfo)
      if (next === false) return false
      after = next
    } while (after)
    return changes.size - start === expected
  }
  const complete =
    (await collect(range, matched)) &&
    changes.size === matched &&
    (await reader.count(range)) === matched
  return { matched, complete }
}
