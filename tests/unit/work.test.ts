import { test, expect } from 'bun:test'
import { rejects } from 'node:assert/strict'
import { countOpened, countReviews } from '../../scripts/gh/work'
import type { SearchReader } from '../../scripts/gh/search'

const year = { start: '2025-01-01', end: '2025-12-18' }
const user = { __typename: 'User', id: 'owner' }
const last = { hasNextPage: false, endCursor: null }
const first = { hasNextPage: true, endCursor: 'more' }
const item = { id: 'item', author: user, createdAt: '2025-03-25T16:03:04Z' }
const review = { id: 'r', author: user, submittedAt: '2025-12-18T23:59:59Z', state: 'APPROVED' }

function search(nodes: unknown[]): SearchReader {
  return {
    count: async () => nodes.length,
    page: async () => ({
      viewer: user,
      search: { nodes, issueCount: nodes.length, pageInfo: last },
    }),
  }
}

test('opened counts exclude bots and other authors returned by search', async () => {
  const api = search([
    item,
    { ...item, id: 'b', author: { __typename: 'Bot' } },
    { ...item, id: 'x', author: { ...user, id: 'other' } },
  ])
  expect(await countOpened(year, api)).toBe(1)
  for (const invalid of [{ author: null }, { createdAt: '2025-12-19T00:00:00Z' }]) {
    await rejects(countOpened(year, search([{ ...item, ...invalid }])), /verify opened/)
  }
})

test('reviews use submission dates and count each PR once even across review pages', async () => {
  const older = {
    ...item,
    createdAt: '2024-09-01T00:00:00Z',
    reviews: {
      totalCount: 5,
      pageInfo: first,
      nodes: [
        review,
        { ...review, id: 'pending', state: 'PENDING', submittedAt: null },
        { ...review, id: 'before', submittedAt: '2024-12-31T23:59:59Z' },
      ],
    },
  }
  const outside = {
    ...item,
    id: 'later',
    reviews: {
      totalCount: 1,
      pageInfo: last,
      nodes: [{ ...review, id: 'other', submittedAt: '2025-12-19T01:00:00Z' }],
    },
  }
  const api = {
    ...search([older, outside]),
    moreReviews: async (id: string, after: string) =>
      id === older.id && after === 'more'
        ? {
            totalCount: 5,
            pageInfo: last,
            nodes: [
              { ...review, id: 'also', state: 'COMMENTED', submittedAt: '2025-01-01T00:00:00Z' },
              { ...review, id: 'after', submittedAt: '2025-12-19T00:00:00Z' },
            ],
          }
        : null,
  }
  expect(await countReviews(year, api)).toEqual({ reviewed: 1, reviews: 2 })
})

test('missing, truncated or mismatched reviews cannot become an annual total', async () => {
  const good = { totalCount: 1, pageInfo: last, nodes: [review] }
  for (const reviews of [
    null,
    { ...good, totalCount: 2 },
    { ...good, pageInfo: first },
    { ...good, nodes: [review, review], totalCount: 2 },
    { ...good, nodes: [{ ...review, submittedAt: null }] },
    { ...good, nodes: [{ ...review, author: { id: 'other' } }] },
    { ...good, nodes: [{ ...review, state: 'UNKNOWN' }] },
  ]) {
    await rejects(
      countReviews(year, { ...search([{ ...item, reviews }]), moreReviews: async () => null }),
      /verify submitted/,
    )
  }
})
