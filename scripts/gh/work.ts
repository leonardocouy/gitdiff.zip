import { isRecord, type Range } from '../../src/calendar/validate'
import { request, searchReader } from './queries'
import { cursor, walkSearch, type SearchReader } from './search'

function within(value: unknown, range: Range) {
  if (typeof value !== 'string') return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const day = date.toISOString().slice(0, 10)
  return day >= range.start && day <= range.end
}

export async function countOpened(range: Range, reader: SearchReader) {
  let opened = 0
  const result = await walkSearch(range, reader, async (node, viewer, span) => {
    if (!within(node.createdAt, span) || !isRecord(node.author)) return false
    if (node.author.__typename === 'Bot') return true
    if (node.author.__typename !== 'User' || typeof node.author.id !== 'string') return false
    if (node.author.id === viewer) opened++
    return true
  })
  if (!result.complete)
    throw new Error('We couldn’t verify opened pull requests and issues. Run the scan again.')
  return opened
}

type ReviewsReader = SearchReader & {
  moreReviews: (id: string, after: string) => Promise<unknown>
}

export async function countReviews(range: Range, reader: ReviewsReader) {
  const seen = new Set<string>()
  let reviews = 0
  let reviewed = 0
  // A review in January may belong to a change opened the previous year.
  const result = await walkSearch(
    { start: '2008-01-01', end: range.end },
    reader,
    async (node, viewer, span) => {
      if (!within(node.createdAt, span) || !isRecord(node.reviews)) return false
      const total = node.reviews.totalCount
      if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) return false
      const start = reviews
      let read = 0
      let page: unknown = node.reviews
      while (isRecord(page) && page.totalCount === total && Array.isArray(page.nodes)) {
        for (const review of page.nodes) {
          if (
            !isRecord(review) ||
            typeof review.id !== 'string' ||
            !review.id ||
            seen.has(review.id) ||
            !isRecord(review.author) ||
            review.author.id !== viewer
          )
            return false
          seen.add(review.id)
          read++
          if (review.state === 'PENDING') continue
          if (
            review.state !== 'APPROVED' &&
            review.state !== 'CHANGES_REQUESTED' &&
            review.state !== 'COMMENTED' &&
            review.state !== 'DISMISSED'
          )
            return false
          const submitted = within(review.submittedAt, range)
          if (submitted === null) return false
          if (submitted) reviews++
        }
        const next = cursor(page.pageInfo)
        if (next === null) {
          if (reviews > start) reviewed++
          return read === total
        }
        if (!next || !page.nodes.length || read >= total) return false
        page = await reader.moreReviews(node.id, next)
      }
      return false
    },
  )
  if (!result.complete) throw new Error('We couldn’t verify submitted reviews. Run the scan again.')
  return { reviewed, reviews }
}

const reviewFields = `reviews(author:$who,first:20,after:$more){
  totalCount pageInfo{hasNextPage endCursor} nodes{id state submittedAt author{...on User{id}}}
}`

export async function collectWork(range: Range) {
  const { viewer } = await request('query {viewer{login}}', {})
  if (!isRecord(viewer) || typeof viewer.login !== 'string' || !viewer.login)
    throw new Error('GitHub didn’t identify your account. Check gh auth status.')
  const who = viewer.login
  const page = (
    type: 'Issue' | 'PullRequest',
    review = false,
  ) => `query Work($q:String!,$after:String${review ? ', $who:String!, $more:String' : ''}){
    viewer{id}
    search(type:ISSUE,query:$q,first:100,after:$after){
      issueCount pageInfo{hasNextPage endCursor}
      nodes{...on ${type}{id createdAt ${review ? reviewFields : 'author{__typename ...on User{id}}'}}}
    }
  }`
  const created = ({ start, end }: Range) => ' created:' + start + '..' + end
  const opened = await countOpened(
    range,
    searchReader((span) => 'is:pr author:@me' + created(span), page('PullRequest')),
  )
  const issues = await countOpened(
    range,
    searchReader((span) => 'is:issue author:@me' + created(span), page('Issue')),
  )
  const reviewCounts = await countReviews(range, {
    ...searchReader(
      (span) => 'is:pr reviewed-by:@me -author:@me updated:>=' + range.start + created(span),
      page('PullRequest', true),
      { who },
    ),
    async moreReviews(id, more) {
      const { node } = await request(
        `query More($id:ID!,$who:String!,$more:String!){
        node(id:$id){...on PullRequest{${reviewFields}}}
      }`,
        { id, who, more },
      )
      return isRecord(node) ? node.reviews : null
    },
  })
  return { opened, issues, ...reviewCounts }
}
