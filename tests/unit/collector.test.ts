import { expect, test } from 'bun:test'
import { scan, type Reader } from '../../scripts/gh/collect'
import { split } from '../../scripts/gh/search'
import { readInsights } from '../../src/calendar/evidence'

const range = { start: '2024-02-28', end: '2024-03-01' }
const pageInfo = { hasNextPage: false, endCursor: null }
const changed = { path: 'private.ts', changeType: 'ADDED' }
const item = {
  id: 'x',
  mergedAt: '2024-02-29T14:13:00Z',
  title: 'FIX(parser): sensitive',
  author: { __typename: 'User', id: 'owner' },
  repository: { id: 'repo', primaryLanguage: { name: 'TypeScript' } },
  files: { totalCount: 1, pageInfo, nodes: [changed] },
}
const query = (nodes: unknown[], extra = {}) => ({
  viewer: { id: 'owner' },
  search: { issueCount: nodes.length, pageInfo, nodes, ...extra },
})
const reader = (nodes: unknown[]): Reader => ({
  count: async () => nodes.length,
  page: async () => query(nodes),
  moreFiles: async () => null,
})
test('splits on UTC dates without losing leap day or repeating a day', () => {
  expect(split(range)).toEqual([
    { start: range.start, end: '2024-02-29' },
    { start: range.end, end: range.end },
  ])
  expect(split({ start: range.start, end: range.start })).toBeNull()
})
test('fully paged changes count once per family and exclude other identities', async () => {
  const more = {
    totalCount: 3,
    nodes: [changed],
    pageInfo: { hasNextPage: true, endCursor: 'next' },
  }
  const bot = { ...item, id: 'b', author: { __typename: 'Bot' } }
  const api = reader([
    { ...item, files: more },
    bot,
    { ...item, id: 'c', title: 'hotfix: sensitive' },
  ])
  api.moreFiles = async () => ({
    totalCount: 3,
    pageInfo,
    nodes: [
      { ...changed, path: 'other.tsx' },
      { ...changed, path: 'foo.py' },
    ],
  })
  const current = await scan(range, api)
  expect(readInsights({ version: 1, current, previous: null }, range).current).toMatchObject({
    searchComplete: true,
    filesComplete: true,
    matched: 3,
    excludedAuthors: 1,
    merged: 2,
    projects: 1,
    fix: 1,
    hotfix: 1,
    files: { ts: 2, python: 1 },
    duets: [{ a: 'ts', b: 'python', hits: 1 }],
    repairWeekdays: [0, 0, 0, 0, 2, 0, 0],
  })
  expect(JSON.stringify(current)).not.toMatch(/private|sensitive|repo|owner|foo.py/)
})
test('a truncated file list keeps repair counts without language evidence', async () => {
  const current = await scan(range, reader([{ ...item, files: { ...item.files, totalCount: 2 } }]))
  expect(current).toMatchObject({ searchComplete: true, filesComplete: false, fix: 1 })
})
test('incomplete search pages cannot be used as annual totals', async () => {
  for (const nodes of [
    [null],
    [item, item],
    [{ ...item, author: null }],
    [{ ...item, mergedAt: '2023-12-01T01:01:00Z' }],
  ]) {
    expect((await scan(range, reader(nodes))).searchComplete).toBeFalse()
  }
  const api = reader([item])
  api.page = async () => query([item], { pageInfo: { hasNextPage: true, endCursor: null } })
  expect((await scan(range, api)).searchComplete).toBeFalse()
  let initial = true
  api.count = async () => {
    if (initial) {
      initial = false
      return 1
    }
    return 2
  }
  api.page = async () => query([item])
  expect((await scan(range, api)).searchComplete).toBeFalse()
})
test('splits a search over 1000 and checks the count after both pages', async () => {
  const api = reader([])
  api.count = async (r) => (r.start === r.end ? 501 : r.end === range.end ? 1002 : 501)
  api.page = async (r) =>
    query(
      Array.from({ length: 501 }, (_, i) => ({
        ...item,
        id: r.start + i,
        mergedAt: r.start + 'T13:00:00Z',
      })),
    )
  expect(await scan(range, api)).toMatchObject({
    matched: 1002,
    merged: 1002,
    searchComplete: true,
    projects: 1,
  })
  const full = { start: range.start, end: range.start }
  api.count = async () => 1001
  expect((await scan(full, api)).searchComplete).toBeFalse()
})

test('deleting and re-adding a path is distinct from a repeated file entry', async () => {
  const withFiles = (changeType: string) =>
    reader([
      { ...item, files: { totalCount: 2, pageInfo, nodes: [{ ...changed, changeType }, changed] } },
    ])
  const replaced = await scan(range, withFiles('DELETED'))
  expect(replaced.filesComplete).toBeTrue()
  expect(replaced.files.ts).toBe(1)
  expect((await scan(range, withFiles('ADDED'))).filesComplete).toBeFalse()
})
