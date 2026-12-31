import { availableTopics, FocusError, type Selection } from './focus'
import { previousRange } from './evidence'
import { yearRange } from './validate'

const calendar =
  'contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}'
const summary =
  'contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}'
const comparison = `def comparison: .contributionCalendar | [.weeks[].contributionDays[]] as $d |
 if ([$d[].contributionCount]|add) != .totalContributions then error(1) else
 {prior:{start:$d[0].date,end:$d[-1].date,total:.totalContributions,active:([$d[]|select(.contributionCount>0)]|length)}} end;`

export function exportArgs(year: number, today?: string) {
  const range = yearRange(year, today)
  const prior = previousRange(range)
  const query = `query($from:DateTime!,$to:DateTime!${prior ? ', $c:DateTime!, $d:DateTime!' : ''}){
   viewer{y:contributionsCollection(from:$from,to:$to){
    commits:totalCommitContributions repos:totalRepositoriesWithContributedCommits reviews:totalPullRequestReviewContributions
    opened:totalPullRequestContributions issues:totalIssueContributions restricted:restrictedContributionsCount ${calendar}}
    ${prior ? 'p:contributionsCollection(from:$c,to:$d){' + summary + '}' : ''}}}`
  const filter = `${comparison} if .errors then error(1) else .data.viewer | (.y | .contributionCalendar + {extras:del(.contributionCalendar)}) + (if .p then .p|comparison else {} end) end`
  return [
    'api',
    'graphql',
    '--hostname',
    'github.com',
    '-f',
    'query=' + query,
    '-f',
    'from=' + range.start + 'T00:00:00Z',
    '-f',
    'to=' + range.end + 'T23:59:59Z',
    ...(prior
      ? ['-f', 'c=' + prior.start + 'T00:00:00Z', '-f', 'd=' + prior.end + 'T23:59:59Z']
      : []),
    '--jq',
    filter,
  ]
}

export function exportCommand(year: number, selected: Selection = availableTopics(year)) {
  const suffix = selected.length === availableTopics(year).length ? '' : '-' + selected.join('-')
  const name = 'calendar-' + year + suffix + '.json'
  return `(umask 077 && set -C && data=$(${quickCommand(year, undefined, selected)}) && printf '%s\\n' "$data" > ${name})`
}

function matches(selected: Selection, prefix: string, start: string, end: string) {
  const window = ' created:' + start + '..' + end
  const search = (name: string, query: string) =>
    `${prefix}${name}:search(type:ISSUE,query:"${query}"){issueCount}`
  const pulls = selected.includes('pulls')
  return [
    pulls && search('prs', 'is:pr author:@me' + window),
    pulls && search('issues', 'is:issue author:@me' + window),
    selected.includes('reviews') &&
      search('reviewed', 'is:pr reviewed-by:@me -author:@me' + window),
    pulls &&
      (prefix || !selected.includes('fixes')) &&
      search('merged', 'is:pr author:@me is:merged merged:' + start + '..' + end),
  ]
    .filter(Boolean)
    .join(' ')
}

const fragment = `fragment Languages on ContributionsCollection{commits:totalCommitContributions repos:totalRepositoriesWithContributedCommits by:commitContributionsByRepository(maxRepositories:100){repository{primaryLanguage{name}} contributions{totalCount}}}`
const groups = `def langs: .by|group_by(.repository.primaryLanguage.name)|map([.[0].repository.primaryLanguage.name, (map(.contributions.totalCount)|add)]);`
const markers = String.raw`.viewer.id as $me|
 (.s.nodes|unique_by(.id)|map(select(.author.id==$me and .mergedAt))) as $prs|
 ($prs|map({mergedAt,kind:(.title|match("(^|[^a-z0-9_-])(fix|hotfix)([(][^()]+[)])?!?:[[:space:]]*[^[:space:]]";"i").captures[1].string|ascii_downcase)})) as $fix|
 ($fix|map(select(.kind=="hotfix"))|length) as $hot|`
const sample = `merged:.s.issueCount,checked:($prs|length),fix:(($fix|length)-$hot),hotfix:$hot,
 weekdays:(reduce $fix[] as $v ([0,0,0,0,0,0,0];.[($v.mergedAt|fromdateiso8601|gmtime|.[6])]+=1))`

function details(selected: Selection, all: boolean, prior: boolean) {
  if (all)
    return `extras:($y|del(.by,.contributionCalendar)),
        work:{opened:.prs.issueCount,issues:.issues.issueCount,reviewed:.reviewed.issueCount},
        activity:{languages:($y|langs),previous:(if $p then {merged:.pastmerged.issueCount}+($p|{commits,repos,languages:langs}) else null end),
        ${sample}}`
  const rows = (key: string) => {
    const merged = !key && selected.includes('fixes') ? 's' : key + 'merged'
    return `{opened:.${key}prs.issueCount,merged:.${merged}.issueCount,issues:.${key}issues.issueCount}`
  }
  const fields = [
    selected.includes('rhythm') && 'rhythm:true',
    selected.includes('languages') &&
      `languages:{current:($y|{commits,repos,languages:langs}),previous:(if $p then $p|{commits,repos,languages:langs} else null end)}`,
    selected.includes('pulls') &&
      `pulls:{current:${rows('')},previous:${prior ? rows('past') : 'null'}}`,
    selected.includes('reviews') &&
      `reviews:{reviewed:.reviewed.issueCount,before:${prior ? '.pastreviewed.issueCount' : 'null'}}`,
    selected.includes('fixes') && `fixes:{${sample}}`,
    prior && 'comparison:($p|comparison|.prior)',
  ]
  return 'scope:{' + fields.filter(Boolean).join(',') + '}'
}

export function quickCommand(
  year: number,
  today?: string,
  selected: Selection = availableTopics(year),
) {
  const { start, end } = yearRange(year, today)
  const enabled = availableTopics(year).filter((key) => selected.includes(key))
  if (!enabled.length) throw new FocusError('Choose at least one topic.')
  const all = enabled.length === availableTopics(year).length
  const prior = enabled.includes('comparison') ? previousRange({ start, end }) : null
  const languages = enabled.includes('languages')
  const checkTitles = enabled.includes('fixes')
  const query = `query($a:DateTime!,$b:DateTime!${checkTitles ? ',$q:String!' : ''}${prior ? ',$c:DateTime!,$d:DateTime!' : ''}){
  viewer{${checkTitles ? 'id' : ''} y:contributionsCollection(from:$a,to:$b){
   ${calendar}
   ${all ? 'reviews:totalPullRequestReviewContributions opened:totalPullRequestContributions issues:totalIssueContributions restricted:restrictedContributionsCount' : ''}
   ${languages ? '...Languages' : ''}}
   ${prior ? 'p:contributionsCollection(from:$c,to:$d){' + summary + (languages ? ' ...Languages' : '') + '}' : ''}}
  ${matches(enabled, '', start, end)}
  ${prior ? matches(enabled, 'past', prior.start, prior.end) : ''}
  ${checkTitles ? 's:search(type:ISSUE,query:$q,first:100){issueCount nodes{...on PullRequest{id title mergedAt author{...on User{id}}}}}' : ''}}
  ${languages ? fragment : ''}`
  const jq = `${prior ? comparison : ''} ${languages ? groups : ''}
   if .errors then error(1) else .data|.viewer.y as $y|.viewer.p as $p|
   ${checkTitles ? markers : ''}
   ${all && prior ? '{opened:.pastprs.issueCount,issues:.pastissues.issueCount,reviewed:.pastreviewed.issueCount} as $priorWork|' : ''}
   {totalContributions:$y.contributionCalendar.totalContributions,
    days:[$y.contributionCalendar.weeks[].contributionDays[]|[.date,.contributionCount,.contributionLevel[:2]]],
    ${details(enabled, all, Boolean(prior))}}
   ${all && prior ? '+ ($p|comparison|.prior.work=$priorWork)' : ''}|@json end`
  return [
    'gh api graphql --hostname github.com',
    "-f 'query=" + query.replace(/\s+/g, ' ') + "'",
    '-f a=' + start + 'T00:00:00Z',
    '-f b=' + end + 'T23:59:59Z',
    ...(prior ? ['-f c=' + prior.start + 'T00:00:00Z', '-f d=' + prior.end + 'T23:59:59Z'] : []),
    ...(checkTitles
      ? ["-f 'q=is:pr is:merged author:@me merged:" + start + '..' + end + " sort:created-desc'"]
      : []),
    "--jq '" + jq.trim().replace(/\s+/g, ' ') + "'",
  ].join(' ')
}
