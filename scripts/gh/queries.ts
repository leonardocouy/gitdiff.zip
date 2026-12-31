import { isRecord, type Range } from '../../src/calendar/validate'
import type { SearchReader } from './search'
import type { Reader } from './collect'

const info = 'pageInfo {hasNextPage endCursor}'
const files = `totalCount ${info} nodes {path changeType}`
const countQuery = 'query Count($q:String!){search(query:$q,type:ISSUE){issueCount}}'
const pageQuery = `query Page($q:String!,$after:String){
 viewer{id}
 search(query:$q,type:ISSUE,first:50,after:$after){
  issueCount ${info}
  nodes{... on PullRequest{
   id title mergedAt author{__typename ... on User{id}}
   repository{id primaryLanguage{name}}
   files(first:100){${files}}
  }}
 }
}`
const fileQuery = `query Files($id:ID!,$after:String!){
 node(id:$id){...on PullRequest{files(first:100,after:$after){${files}}}}
}`
function merged({ start, end }: Range) {
  return 'is:pr is:merged author:@me merged:' + start + '..' + end
}

export async function gh(args: string[], payload?: string) {
  const child = Bun.spawn([process.env.GH_PATH || 'gh', ...args], {
    stdin: payload ? new Response(payload) : 'ignore',
    stdout: 'pipe',
    stderr: 'ignore',
  })
  const body = await new Response(child.stdout).text()
  if ((await child.exited) !== 0)
    throw new Error('GitHub request failed. Check gh auth status and the GraphQL rate limit.')
  try {
    return JSON.parse(body) as unknown
  } catch {
    throw new Error('We couldn’t read GitHub’s response. Run the command again.')
  }
}

export async function request(query: string, variables: Record<string, string | null>) {
  const result = await gh(
    ['api', 'graphql', '--hostname', 'github.com', '--input', '-'],
    JSON.stringify({ query, variables }),
  )
  if (!isRecord(result) || 'errors' in result || !isRecord(result.data))
    throw new Error('GitHub returned partial results. Run the command again later.')
  return result.data
}
export function searchReader(
  search: (range: Range) => string,
  query: string,
  args: Record<string, string> = {},
): SearchReader {
  return {
    async count(range) {
      const { search: result } = await request(countQuery, { q: search(range) })
      if (
        !isRecord(result) ||
        typeof result.issueCount !== 'number' ||
        !Number.isSafeInteger(result.issueCount) ||
        result.issueCount < 0
      )
        throw new Error('GitHub didn’t return a usable search count. Try again later.')
      return result.issueCount
    },
    page(range, after) {
      return request(query, { q: search(range), after, ...args })
    },
  }
}

export function githubReader(): Reader {
  return {
    ...searchReader(merged, pageQuery),
    async moreFiles(id, after) {
      const { node } = await request(fileQuery, { id, after })
      return isRecord(node) ? node.files : null
    },
  }
}
