# Personal Stories Implementation Plan

> Historical proposal. The [current director](../../agents/director.md) uses aggregate counts to select the highlights, tone and music automatically. The browser writes the captions.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers-extended-cc:subagent-driven-development (recommended) or superpowers-extended-cc:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give each person a verified 15-second story, a portable GitHub CLI import and an optional, human-approved closing line.

**Architecture:** A CLI collects private evidence locally. The browser validates an aggregate file, chooses eligible stories and renders immutable edits. An optional Cloudflare Worker exchanges only approved cue codes for suggested closers.

**Tech Stack:** Astro, strict TypeScript, Bun, GitHub CLI, Cloudflare Workers, OpenRouter Chat Completions, Canvas, WebCodecs and Playwright.

**Spec:** [Product brief](../specs/2026-12-17-personal-stories.md) · [Experiment log](../../research/2026-12-17-story-bench/README.md) · [Agent entry point](../../../AGENTS.md)

## Global Constraints

- Start from `107fbea` or a descendant. Use the RetroGH checkout. Review `git status -sb` and `git log -4 --oneline`. Preserve unrelated changes. Run `bun install --frozen-lockfile` on a clean checkout.
- Keep one Bun package, the existing public lookup and an entirely local, free story path. No database. No public upload of private evidence. No extra GitHub scopes.
- Never write credentials, raw responses, personal histories, titles, paths, handles or repository identifiers to source, traces, analytics, logs or CI fixtures. Store only the aggregate file requested by its owner.
- Use English. Keep 1080 × 1920, 30 fps, 450 frames, stereo AAC and six visual choices. Preserve the approved Skyline Classic frame for frame. Keep existing choices working through Task 5. Task 6 proposes the redesign of the other five. Preserve keyboard support, safe areas, sound-off comprehension and reduced motion.
- The model has no authority over counts, identities, rankings, dates or factual captions. No automatic paid calls on import, load, replay, style change, cancellation or export.
- Keep deployments, extension publication, creation of remote repositories and live secret provisioning outside this plan. Require a later release decision. All acceptance checks below use synthetic data unless explicitly described as operator checks.

**User decisions (already made):**

- Prefer a single portable `gh` command.
- Use fixed and personalized scenes. Explore language changes, fixes, surprises and humor.
- Use OpenRouter to trial fast, low-cost models. Protect the local key.
- Respect the GitHub palette. Use code, machines and futuristic motion to distinguish the cuts. Keep Skyline as the reference.
- Present the plan before changing the application.

The source selection, eligibility thresholds, extension packaging, provider and review flow below are recommendations. The research and private mockups are complete. Product implementation remains pending.

## Review Focus

1. A user changes years while loading private JSON. Reject late results and prevent any public lookup. Task 1.
2. Search crosses 1,000 items, returns a bot or changes during pagination. Count only verified, distinct records and suppress unsupported claims. Tasks 2–3.
3. A leap boundary, a tied count, restricted history or an ambiguous extension suggests a false debut. Require explicit evidence. Tasks 2–4.
4. A style or ending changes while export is preparing. One frozen edit must drive the captions, art, transcript and downloaded file. Tasks 5, 6 and 8.
5. The model hallucinates a weekday, returns junk or responds after consent is withdrawn. Preserve a playable local film without new charges. Tasks 7–8.

---

## File map and delivery order

| Area | Responsibility | Tasks |
| --- | --- | --- |
| `src/calendar/`, `src/ui/Creator.astro` | Command, file, weekend and manual paste boundaries | 1–2 |
| `scripts/gh/` | Authenticated GitHub reads, pagination, evidence and owner-only writes | 2–3 |
| `src/story/` | Eligibility, captions, visuals and transcript | 4–6 |
| `scripts/music/`, `public/music/`, `public/posters/` | Score, synchronized cuts and previews | 6 |
| `src/server/`, `src/pages/api/` | One guarded, optional provider request | 7 |
| `src/ui/Review.astro`, `src/ui/review.ts` | Story selection, consent, cancellation and player state | 5, 8 |
| `tests/`, `docs/agents/` | Privacy, output, regression and operator checks | 1–9 |

First ship Quick and the calendar-only Weekend story. Work through Tasks 1, 2, 4 and 5 for that path. Task 3 adds optional detail collection. The first playable cut can use a synthetic evidence fixture before the CLI ships. Deliver local personalized stories before the paid feature. Keep each task on one reviewable commit. See the [task ledger](2026-12-17-personal-stories.md.tasks.json) for dependencies.

### Task 1 — Quick import and weekend counts

**Goal:** Run a portable GitHub CLI query and find weekend stories entirely from the local calendar.

**Files:** Create `src/calendar/weekends.ts` and `tests/unit/weekends.test.ts`. Modify `src/calendar/command.ts`, `src/calendar/import.ts`, `src/ui/Creator.astro`, `src/ui/creator.ts` and `src/styles/global.css`. Test `tests/unit/command.test.ts` and `tests/e2e/creator.spec.ts`.

**Acceptance Criteria:**

- [ ] One line works without a separate jq, shell substitution, a redirect or Bun. The existing private file command remains available.
- [ ] Pasting accepts the same cutoff, size limit and validation as a file. Invalid or stale input cannot trigger a public request.
- [ ] A leading Sunday and trailing Saturday cannot create extra weekend pairs. A day with multiple contributions counts once.

**Verify:** `bun test tests/unit/command.test.ts tests/unit/import.test.ts tests/unit/weekends.test.ts && bun run build && bun run test:e2e`

**Steps:**

- [ ] In the command tests, import `quickCommand` alongside `exportCommand`. Keep the existing mode and overwrite test. Run the unit command and confirm the missing export fails.

```ts
test('bounds a portable command to the selected dates', () => {
  const command = quickCommand(2024, '2024-02-29')
  expect(command).toContain('gh api graphql --hostname github.com')
  expect(command).toContain('b=2024-02-29T23:59:59Z')
  expect(command).not.toMatch(/[\r\n]|&&|\$\(|> calendar/)
  expect(() => quickCommand(2025, '2024-02-29')).toThrow()
})
```

- [ ] Use the tested variable syntax. All arguments containing a dollar sign or spaces are single-quoted. The static query has no user interpolation. Only the validated range varies. Preserve `exportArgs` and `exportCommand` for the file option.

```ts
export function quickCommand(year: number, today?: string) {
  const { start, end } = yearRange(year, today)
  const doc = 'query($a:DateTime!,$b:DateTime!){viewer{y:contributionsCollection(from:$a,to:$b){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}} commits:totalCommitContributions reviews:totalPullRequestReviewContributions opened:totalPullRequestContributions issues:totalIssueContributions restricted:restrictedContributionsCount repos:totalRepositoriesWithContributedCommits}}}'
  const jq = 'if .errors then error(1) else .data.viewer.y|.contributionCalendar+{extras:del(.contributionCalendar)}|@json end'
  return [
    'gh api graphql --hostname github.com',
    "-f 'query=" + doc + "'",
    '-f a=' + start + 'T00:00:00Z',
    '-f b=' + end + 'T23:59:59Z',
    "--jq '" + jq + "'",
  ].join(' ')
}
```

- [ ] In `#import-help` show Quick and the existing file instructions. Name the textarea **Calendar JSON** without an HTML `name`. Put the command in a read-only field with a copy button. Give the paste field `autocomplete="off"` and `spellcheck="false"`. Use a type-button **Read JSON**. Explain that terminal and clipboard history may retain the response. Never call `navigator.clipboard.readText`.
- [ ] Extract the current `file.onchange` body into `readOwnerFile(selected: File)`. Both sources call it. Use `new File([text], 'calendar.json', { type: 'application/json' })` for paste. Reset `local` before each read. Clear text on success, year/source changes and exit. In `form.onsubmit` return a local error if `importing && !local` before evaluating `lookup`. Apply `if (!importing)` to lookup failure analytics too. Enforce a new operation signal before each read. Check the same signal after awaiting the file to prevent a stale selection.
- [ ] Use the existing `ownerFile` fixture. Assert the visible result, network behavior and the invalid-input branch. Hold `File.text()` in an isolated test to switch years before resolving. The prior result must never enable submission. Run the complete verify command. Expect all prior import tests and these cases to pass.

```ts
test('private paste can be corrected without calling the server', async ({ page }) => {
  const outgoing: string[] = []
  page.on('request', r => { if (r.method() === 'POST') outgoing.push(r.url()) })
  await page.goto('/')
  await page.getByText('Import my calendar', { exact: true }).click()
  await page.getByLabel('Year', { exact: true }).selectOption('2025')
  const box = page.getByLabel('Calendar JSON')
  await box.fill('{"errors":[{}]}')
  await page.getByRole('button', { name: 'Read JSON' }).click()
  await expect(page.getByRole('alert')).toContainText(/calendar/i)
  await box.fill(ownerFile.buffer.toString())
  await page.getByRole('button', { name: 'Read JSON' }).click()
  await page.getByRole('button', { name: 'Make my video' }).click()
  await expect(page.getByText('Local file', { exact: true })).toBeVisible()
  expect(outgoing).toEqual([])
})
```

- [ ] In `tests/unit/weekends.test.ts` start with a calendar from Sunday to Saturday. It contains two full weekends, a partial Sunday and a partial Saturday. Expect one double and one single. Import `weekends` from `src/calendar/weekends.ts`. Confirm a failing test before implementing it.

```ts
test('uses only complete UTC pairs and counts days once',()=>{
  const days=Array.from({length:21},(_,i)=>{
    const count=[0,6,7,14,20].includes(i)?8:0
    return {date:new Date(Date.UTC(2025,0,5+i)).toISOString().slice(0,10),count}
  })
  expect(weekends(days)).toEqual({active:[true,true],both:1})
  expect(weekends(days.slice(0,7))).toEqual({active:[],both:0})
})
```

- [ ] Consume the validated, ordered calendar. The function also works on public dates. Preserve the order for the radar. No additional API call is necessary.

```ts
export function weekends(days:readonly {date:string,count:number}[]) {
  const active:boolean[]=[]
  let both=0
  for (const [i,sat] of days.entries()) {
    const sun=days[i+1]
    if (new Date(sat.date).getUTCDay()!==6 || !sun || new Date(sun.date).getUTCDay()!==0) continue
    active.push(sat.count>0 || sun.count>0)
    if (sat.count>0 && sun.count>0) both++
  }
  return {active,both}
}
```

- [ ] Commit the listed files with `feat: support a portable GitHub calendar import and weekend counts`.

### Task 2 — Evidence contract and local counting

**Goal:** Validate optional summaries and derive counts from private metadata without serializing the source records.

**Files:** Create `src/calendar/evidence.ts` and `scripts/gh/count.ts`. Modify `src/calendar/import.ts` and `tests/fixtures/profile.ts`. Test `tests/unit/evidence.test.ts` and `tests/unit/import.test.ts`.

**Acceptance Criteria:**

- [ ] Unknown data, impossible counts, tied weekdays and malformed coverage cannot become confident claims. The original export format and the new optional sections both load.
- [ ] Repeated files in one PR yield at most one hit per family. A bot, deleted file, ambiguous Markdown or casual “fix” mention cannot inflate a fact.

**Verify:** `bun test tests/unit/evidence.test.ts tests/unit/import.test.ts`

**Steps:**

- [ ] Import `familiesFor` and `repairKind` from `scripts/gh/count.ts`. Start with these public behavior tests. Confirm the command fails before adding the module.

```ts
test('uses title prefixes, not incidental mentions', () => {
  expect(['fix(auth)!: retry', 'HOTFIX: ship', 'docs: fix guide', 'fixture', 'fix:']
    .map(repairKind)).toEqual(['fix', 'hotfix', null, null, null])
})
test('counts once per change and skips misleading paths', () => {
  const paths = ['a.ts', 'ui/b.tsx', 'README.md', 'vendor/a.py', 'a.rs', 'x.min.js']
  const files = paths.map(path => ({ path, changeType: 'MODIFIED' }))
  files.push({ path: 'gone.py', changeType: 'DELETED' })
  expect([...familiesFor(files, 'TypeScript')]).toEqual(['ts'])
  expect([...familiesFor(files, 'Rust')]).toEqual(['ts', 'rust'])
})
```

- [ ] Put the following types and shared constants in `evidence.ts`. Keep the existing `totalContributions` and `weeks` top level. The quick path may supply `extras`. The detailed CLI also supplies `insights`. File names and IDs never cross this boundary.

```ts
export const families = ['ts', 'python', 'js', 'go', 'rust'] as const
export type Family = (typeof families)[number]
export type Counts = Record<Family, number>
export type Period = {
  from: string
  through: string
  searchComplete: boolean
  filesComplete: boolean
  matched: number
  excludedAuthors: number
  merged: number
  projects: number
  fix: number
  hotfix: number
  repairWeekdays: number[]
  files: Counts
  duets: { a: Family, b: Family, hits: number }[]
}
export type Insights = { version: 1, current: Period, previous: Period | null }
export type Extras = Record<'commits' | 'reviews' | 'opened' | 'issues' | 'restricted' | 'repos', number>
```

- [ ] Keep `importCalendar(file, year, today)` returning `Day[]`. Extract shared parsing into `readOwner(file, year, today?)` returning `{ days, extras?, insights? }`. Limit input to 256 KiB. Run the existing calendar and GraphQL error checks first. Validate optional keys at the boundary. Reject unsupported versions and unknown keys within optional sections. Construct a new object from known fields only. Do not retain the original object.
- [ ] Implement `readInsights(input: unknown, range: Range): Insights`. Match current dates exactly. If the previous period exists, align the prior year through the equivalent month and day. Clamp February 29 to 28. Use null when comparison predates 2008. Only omitted sections are optional. Reject a present null section, except for the explicit null previous period. Check every count with `Number.isSafeInteger(n) && n >= 0`. Require seven bins in Sunday-first UTC order. Require duet pairs in `families` order, with no duplicates, self-pairs or zero counts. Each intersection is at most the smaller marginal and at least the sum minus the merged total. Treat an absent pair as zero. Enforce these invariants after parsing.

```ts
function consistent(p: Period) {
  const fixes = p.fix + p.hotfix
  return p.projects <= p.merged && fixes <= p.merged &&
    p.repairWeekdays.length === 7 &&
    p.repairWeekdays.reduce((a,b) => a+b, 0) === fixes &&
    p.merged + p.excludedAuthors <= p.matched &&
    (!p.searchComplete || p.merged + p.excludedAuthors === p.matched) &&
    (!p.filesComplete || p.searchComplete) &&
    families.every(name => p.files[name] <= p.merged)
}
```

- [ ] Implement local title and extension classification in `count.ts`. Import `Family` as a type. The caller supplies only validated GitHub metadata. Add tests for empty titles, repeated IDs, multiplicity, year mismatch and partial file pages.

```ts
export function repairKind(title: string) {
  const kind = /^(fix|hotfix)(?:\([^()\r\n]+\))?!?:\s+\S/i.exec(title.trim())?.[1]?.toLowerCase()
  return kind === 'fix' || kind === 'hotfix' ? kind : null
}
const excluded = new Set(['node_modules','vendor','dist','build','generated','.next','coverage','.venv','target','__generated__','third_party'])
export function familiesFor(files: { path: string, changeType: string }[], primary: string | null) {
  const hits = new Set<Family>()
  for (const f of files) {
    if (!['ADDED','MODIFIED'].includes(f.changeType)) continue
    const parts = f.path.split('/')
    const name = parts.pop()!
    if (parts.some(p => excluded.has(p)) || /\.(?:min|generated)\./.test(name)) continue
    if (/\.(?:ts|tsx|mts|cts)$/.test(name)) hits.add('ts')
    if (/\.(?:js|jsx|mjs|cjs)$/.test(name)) hits.add('js')
    if (name.endsWith('.py')) hits.add('python')
    if (name.endsWith('.go')) hits.add('go')
    if (name.endsWith('.rs') && primary === 'Rust') hits.add('rust')
  }
  return hits
}
```

- [ ] Verify that a period with 8 repairs and 7 matched changes fails. Exercise the file counter with 12 paths across two families in one change. Both counts must equal one. Reject an extra `login` or `paths` member. Check that the sum of overlapping file families may exceed the number of merged requests. A file pair repeated across paths in a single change adds one hit. Reject a pair with 9 hits and only 8 changes in either marginal. Commit the listed files with `feat: validate private story evidence`.

### Task 3 — Native CLI and complete search windows

**Goal:** Produce a usable calendar quickly and save a second aggregate only after collecting optional details.

**Files:** Create `scripts/gh/main.ts`, `scripts/gh/collect.ts` and `scripts/gh/queries.ts`. Modify `scripts/export-calendar.ts`, `src/calendar/command.ts`, `package.json`, `.gitignore` and `docs/agents/github.md`. Test `tests/unit/collector.test.ts`.

**Acceptance Criteria:**

- [ ] `gh retrogh 2026` runs from an isolated local test install. No active profile changes, shell payload, token extraction or overwrite. Private output passes the browser parser.
- [ ] More than 1,000 results, cursor gaps, changed totals, null records, bots, access limits, cancellation and file truncation have explicit outcomes.

**Verify:** `bun test tests/unit/collector.test.ts tests/unit/command.test.ts && bun build --compile scripts/gh/main.ts --outfile dist/gh-retrogh`

**Steps:**

- [ ] Define `scan(range, reader)` in `collect.ts` over a reader with `count(range)`, `page(range, after)` and `moreFiles(id, after)`. The reader returns validated plain records. Test the following public date splitter from the same module. Confirm a missing module fails. Then simulate two pages with the same ID and a changing total. Require `searchComplete === false` in both cases.

```ts
test('splits without duplicating a UTC date', () => {
  expect(split({start:'2024-02-28',end:'2024-03-01'})).toEqual([
    {start:'2024-02-28',end:'2024-02-29'},
    {start:'2024-03-01',end:'2024-03-01'},
  ])
  expect(split({start:'2024-02-29',end:'2024-02-29'})).toBeNull()
})
```

- [ ] Import `Range` from `src/calendar/validate.ts`. Split before paging, solely on the observed search cap. A single overflowing day makes the period incomplete. Avoid an unbounded retry.

```ts
export function split({start,end}: Range): [Range,Range] | null {
  if (start === end) return null
  const day = 86_400_000
  const n = Math.floor((Date.parse(end)-Date.parse(start))/day/2)
  const iso = (i: number) => new Date(Date.parse(start)+i*day).toISOString().slice(0,10)
  return [{start,end:iso(n)},{start:iso(n+1),end}]
}
```

- [ ] Put the search query below in `queries.ts`. Use `query($q:String!){search(type:ISSUE,query:$q){issueCount}}` for counts. Set `q` to `is:pr is:merged author:@me merged:START..END` from the validated dates. The first page has a null cursor. Request only the following fields.

```graphql
query Page($q: String!, $after: String) {
  viewer { id }
  search(type: ISSUE, query: $q, first: 50, after: $after) {
    issueCount
    pageInfo { hasNextPage endCursor }
    nodes {
      ... on PullRequest {
        id title mergedAt
        author { __typename ... on User { id } }
        repository { id primaryLanguage { name } }
        files(first: 100) {
          totalCount pageInfo { hasNextPage endCursor }
          nodes { path changeType }
        }
      }
    }
  }
  rateLimit { remaining resetAt }
}
```

- [ ] Fetch any remaining file pages using `node(id:$id){... on PullRequest{files(first:100,after:$after){totalCount pageInfo{hasNextPage endCursor} nodes{path changeType}}}}` with `$id:ID!` and `$after:String!`. Use a separate set of file paths per PR to detect missing pages. If a file page fails, mark `filesComplete=false`, retain reliable title results and discard file stories. Do not collect diffs or file contents.
- [ ] For each disjoint date window, count all distinct IDs before exclusions. Exclude a known bot or a different verified ID. Treat missing identities, date mismatches, duplicates and nulls as incomplete. Verify every page count, parent split sum and closing search total. Keep the distinct-ID set across windows. Discard it after aggregation. Group titles with `repairKind` and files with `familiesFor`. For each change take the matched set in `families` order. Increment every unordered pair once and omit zero pairs. Count unique repository IDs before discarding them. Derive the weekday from `new Date(mergedAt).getUTCDay()`.
- [ ] In `main.ts` validate the year and capture a single UTC cutoff. Reuse the calendar export path. Use the dispatcher's `GH_PATH` in the extension. Keep local Bun scripts working with `gh`. Submit read-only GraphQL requests through stdin. Reject a nonzero process status, malformed body or partial GraphQL errors. Never include the response or subprocess stderr in an error.

```ts
async function request(gh: string, query: string, variables: Record<string, unknown>) {
  const child = Bun.spawn([gh,'api','graphql','--hostname','github.com','--input','-'], {
    stdin: new Response(JSON.stringify({query,variables})), stdout:'pipe', stderr:'ignore'
  })
  const body = await new Response(child.stdout).text()
  if (await child.exited) throw new Error('GitHub request failed. Check gh auth status.')
  let value: unknown
  try { value = JSON.parse(body) } catch { throw new Error('GitHub returned invalid JSON.') }
  if (!isRecord(value) || 'errors' in value || !isRecord(value.data))
    throw new Error('GitHub returned incomplete results.')
  return value.data
}
```

- [ ] Import `isRecord` from `src/calendar/validate.ts`. Validate each nested response before accumulation. Print only aggregate progress. Write `calendar-YEAR.json` first and `calendar-YEAR-stories.json` second. Use `writeFileSync(path, json, {flag:'wx',mode:0o600})` after `readOwner` succeeds. Use an owner-private destination and verify Windows ACLs before shipping on Windows. A rerun should offer a fresh output directory, never truncate an existing file. Preserve the first file on cancellation, rate limits and auth failures. The current ignore rule covers these names at root. Add `**/calendar-*-stories.json` for nested outputs.
- [ ] Build in the existing package and document an isolated local install. Limit the probe to synthetic reader fixtures in CI. A live check must use an operator's own account outside CI. Confirm the generated file's private mode, no-overwrite behavior, exact denominator and absence of raw metadata. The extension is still local.

```sh
root=$(mktemp -d)
mkdir "$root/gh-retrogh" "$root/out"
bun build --compile scripts/gh/main.ts --outfile "$root/gh-retrogh/gh-retrogh"
(
  export XDG_DATA_HOME="$root/data" XDG_STATE_HOME="$root/state" XDG_CACHE_HOME="$root/cache"
  cd "$root/gh-retrogh" && gh extension install . && cd "$root/out" && gh retrogh 2026
)
```

- [ ] Verify local tests and the CLI matrix. Commit only the listed sources, tests and guide with `feat: collect verified story evidence with GitHub CLI`.

### Task 4 — Local story selection

**Goal:** Select distinct true stories. Show up to three at once and keep Classic available.

**Files:** Create `src/story/angles.ts` and `src/story/edit.ts`. Modify `src/story/compose.ts`, `src/story/transcript.ts` and `tests/fixtures/profile.ts`. Test `tests/unit/angles.test.ts` and `tests/unit/story.test.ts`.

**Acceptance Criteria:**

- [ ] A zero baseline cannot produce infinite growth. Partial, sparse, tied and mismatched inputs never create a new-language or winner claim.
- [ ] Every visible option has two specific beats, a readable source explanation and a local ending. Classic output remains unchanged.

**Verify:** `bun test tests/unit/angles.test.ts tests/unit/story.test.ts`

**Steps:**

- [ ] Use a synthetic period fixture in `tests/fixtures/profile.ts` and import it into the new tests. Import `angles` from `src/story/angles.ts`. Verify that the missing function fails.

```ts
import type { Period } from '../../src/calendar/evidence'
export const syntheticPeriod: Period = {
  from:'2025-01-01', through:'2025-12-31', searchComplete:true, filesComplete:true,
  matched:100, excludedAuthors:0, merged:100, projects:4, fix:12, hotfix:0,
  repairWeekdays:[0,1,1,1,7,2,0],
  files:{ts:51,python:48,js:1,go:0,rust:5}, duets:[{a:'ts',b:'rust',hits:5}],
}
export const syntheticPrevious: Period = {
  ...syntheticPeriod, from:'2024-01-01', through:'2024-12-31',
  files:{ts:30,python:4,js:1,go:0,rust:0}, duets:[],
}
```

```ts
test('partial file evidence removes both comparisons', () => {
  const current = {...syntheticPeriod, filesComplete:false}
  expect(angles(current, syntheticPrevious).map(a=>a.kind)).toEqual(['repair'])
  expect(angles({...current,searchComplete:false},syntheticPrevious)).toEqual([])
})
test('breakout, guest and repair use different evidence', () => {
  expect(angles(syntheticPeriod,syntheticPrevious).map(a=>a.kind))
    .toEqual(['breakout','guest','repair'])
  const tied = {...syntheticPeriod,repairWeekdays:[0,1,1,0,5,5,0]}
  expect(angles(tied,null)).toEqual([])
  const wide = {...tied,projects:17,duets:[...tied.duets,{a:'ts' as const,b:'python' as const,hits:12}]}
  expect(angles(wide,null).map(a=>a.kind)).toEqual(['duet','reach'])
  expect(angles({...wide,filesComplete:false},null).map(a=>a.kind)).toEqual(['reach'])
})
```

- [ ] Import `families`, `Period` and `Family` from `src/calendar/evidence.ts`. Implement `angles(current: Period, previous: Period | null): Angle[]` with the following deterministic rules. The numbers below are proposed editorial thresholds. Never use them as measures of effort or quality.

```ts
export type Angle = {
  kind:'weekend'|'breakout'|'guest'|'repair'|'duet'|'reach'
  hook:string
  setup:string
  reveal:string
  ending:string
  evidence:string
  marks: { before:number, after:number, bins?:readonly number[], families?:readonly Family[], weekends?:readonly boolean[] }
}
function comparison(now: Period, before: Period, f: Family) {
  if (!now.searchComplete || !before.searchComplete || !now.filesComplete ||
      !before.filesComplete || !now.merged || !before.merged) return null
  const a=before.files[f], b=now.files[f]
  if (a===0) return b>=3 ? 'guest' : null
  if (a>=3 && b-a>=10 && b>=2*a && b*before.merged>a*now.merged) return 'breakout'
  return null
}
function repairPeak(p: Period) {
  if (!p.searchComplete || p.fix+p.hotfix<10) return null
  const max=Math.max(...p.repairWeekdays)
  return p.repairWeekdays.filter(n=>n===max).length===1
    ? {weekday:p.repairWeekdays.indexOf(max),count:max} : null
}
```

- [ ] Implement `weekendAngle(story:Story):Angle|null` with `weekends(story.days)`. Offer the story when there are at least four complete pairs and activity on both days of at least two pairs. Set `marks.before` to the number of active weekends, `marks.after` to the number active both days and `marks.weekends` to the boolean array. Date labels and evidence must say that at least one contribution marks a day. Include active pairs, total complete pairs and the count active on both dates. Keep the hook, numbers and local answer together even without `insights`. On a public lookup describe visible activity only. Keep the public example’s original six-style UI for comparison.
- [ ] Test a 2025 Sunday start, a partial weekend, an all-inactive calendar and a leap-year boundary. For a complete pair, set one day to 20 contributions and one to 1. It still counts once. Check that updating contribution levels leaves the result unchanged.

- [ ] Choose the largest absolute gain among eligible breakouts and the largest current count among guest families. Suppress tied winners. Use exact counts in every cut. Include a multiplier only for exact integer ratios. Use a leading family for the guest setup only when its count is strictly highest and distinct from the guest. Otherwise use the previous zero and the current value. Suppress a repair story when its busiest day ties. For Duet, require complete files, at least ten shared changes, one leading pair and at least three changes unique to each side. Reach needs a complete search, ten repositories and twenty merges. Return all qualifying stories in the tested order. Fill `marks` from validated evidence. Breakout and Guest use prior and current counts. Repair uses the total, the peak and seven bins. Duet uses the larger family and the shared count. Supply the selected family keys for labels where relevant. Reach uses merges and repository count. Leave personal data out of IDs.
- [ ] Use these sample lines. Weekend uses a separate twelve-weekend example. Map family codes to the names TypeScript, Python, JavaScript, Go and Rust. Generate dates, singulars and counts with `shortDate` and `countLabel`. Keep `evidence` outside the film. Include both date windows, verified PR counts, excluded authors, UTC rule, family matching method and missing coverage.

| Kind | Hook | Setup | Reveal | Local ending |
| --- | --- | --- | --- | --- |
| Weekend | Free this weekend? | That includes 8 of 12 weekends. | On 5 of them, I worked both days. | How about next year? |
| Breakout | Python had a plot twist. | Last year, 4 changes touched Python files. | This year, 48. That’s 12× as many. | My side quest grew up. |
| Guest | A new player joined my code. | 51 changes touched TypeScript files. | Rust went from 0 to 5 changes. | New player unlocked. |
| Repair | Guess my repair day. | 12 changes were marked as fixes. | 7 landed on Thursdays. | My toolbox has a routine. |
| Duet | Two languages. One change. | 51 changes touched TypeScript. 48 touched Python. | 12 touched both. | My files found a roommate. |
| Reach | How far did my code go? | 100 of my changes made it in. | They landed in 17 repositories. | My code got around. |

- [ ] In `edit.ts` define `type Edit = { angle: Angle, ending: string, mixed?: boolean }` and `type EditedStory = Story & { edit?: Edit }`. Reuse the current `Story` from `compose.ts`. Export `withEdit(story: Story, edit?: Edit): EditedStory` returning `edit ? { ...story, edit } : story`. Keep the base story intact. In `compose.ts` extract the existing pure total and active-day labels if needed. Do not recompute the calendar from the script. Both transcript and renderer consume this exact sequence when there is an edit.

```ts
export function lines(story: Story, edit: Edit) {
  const {angle,ending}=edit
  return [
    angle.hook,
    angle.kind==='weekend' ? 'I built software on '+story.daysLabel+' '+story.period+'.'
      : story.daysLabel+' of building software '+story.period+'.',
    angle.setup,
    angle.reveal,
    countLabel(story.summary.total,'GitHub contribution')+'. '+ending,
  ]
}
```

- [ ] In `describe` accept `EditedStory` and join `lines(story,story.edit)` when present. Retain the current Classic branch. Test a zero baseline, equal file leadership, a leap cutoff and a growth in count with a decline in share. Run verify. Commit the listed paths with `feat: choose personal stories from verified activity`.

### Task 5 — One edit for playback and export

**Goal:** Make each eligible story playable with all six styles, using exactly the same approved text in preview, transcript and MP4.

**Files:** Modify `src/ui/creator.ts`, `src/ui/Review.astro`, `src/ui/review.ts`, `src/ui/player.ts`, `src/story/render.ts`, `src/story/draw.ts`, `src/story/templates/stage.ts`, `src/story/templates/arcade.ts`, `src/story/templates/rally.ts`, `src/export/mp4.ts` and `src/styles/global.css`. Create `src/story/personal-captions.ts`. Test `tests/e2e/personal.spec.ts` and `tests/media/export.spec.ts`.

**Acceptance Criteria:**

- [ ] The synthetic profile offers three detailed scripts and the eligible calendar story. Choosing Classic restores the original transcript and frames. Choice and evidence never enter a URL.
- [ ] All six styles export readable, synchronized films. A change drops the old download and prevents stale preparation from replacing the chosen edit.

**Verify:** `bun run build && bun run test:e2e && bun run test:media`

**Steps:**

- [ ] Use the fixtures from `tests/fixtures/profile.ts`. Add this test in the new Playwright file. Run `bun run build && bun run test:e2e` and expect the missing story controls to fail.

```ts
test('the selected story survives a style change',async ({page})=>{
  const data=JSON.parse(ownerFile.buffer.toString())
  data.insights={version:1,current:syntheticPeriod,previous:syntheticPrevious}
  await page.goto('/')
  await page.getByRole('button',{name:'Import my calendar'}).click()
  await page.getByLabel('Year',{exact:true}).selectOption('2025')
  await page.getByLabel('Calendar file').setInputFiles(fileOf(data))
  await page.getByRole('button',{name:'Make my video'}).click()
  await page.getByRole('radio',{name:/Guess my repair day/}).check()
  await page.getByRole('radio',{name:'Vinyl'}).check()
  await page.getByText('Video transcript').click()
  await expect(page.locator('#transcript')).toContainText('7 landed on Thursdays.')
  expect(page.url()).not.toContain('repair')
  await page.getByRole('radio',{name:'Classic'}).check()
  await expect(page.locator('#transcript')).not.toContainText('Thursdays')
})
```

- [ ] Pass the validated `insights` to `review` as its optional last argument. Add a radio group inside `#customize` named **Story**. Hide the group when there are no eligible alternatives. Always offer Classic. Show at most three alternatives. A button cycles the other options while retaining the selected one. Preserve focus. Never request a new scan to switch groups. Use text nodes for labels and evidence. For real imports, place an eligible Weekend story first. Then append `angles` if the detail record is present. Show the remaining choices with a single **More stories** button. The existing style radios keep the name `style`. Bind the soundtrack with `#track` instead of a generic first select.
- [ ] Capture a single immutable edit on each change. Scope player listeners to an AbortController per preview. Abort the previous controller, pause audio, call `discard()` and replace the player when a script changes. Retain the current style and track. Use the review's existing abort signal for final cleanup. A style change clears a model ending tied to the previous style. Use the following state in `review`.

```ts
let active: EditedStory = story
function choose(edit?: Edit) {
  active = withEdit(story,edit)
  discard()
  get('transcript').textContent=describe(active,style).transcript
}
```

- [ ] Pass `active` to `player`. Capture `const frozen = active` at the start of Save and pass it to `exportMovie` after modules load. Use `EditedStory` at both boundaries. Keep the fieldset disabled until save or cancel completes. The renderer receives the complete film once. It must never fetch copy.
- [ ] Keep Classic as the untouched path. For a mixed Weekend cut, use the local script throughout. In `personal-captions.ts` use the style font, width and header rules from `templates/stage.ts`. Lay out the exact five strings from `lines` at font-ready time. Break at word boundaries. Keep all words inside x=108…972 and y=340…840 with at most three lines. Measure after style case changes. If the chosen closer cannot fit, retain the local ending and tell the viewer. Never crop a name or statistic. Show the same total and singulars as the transcript.
- [ ] For the five beat-based styles keep `shot(frame/30,style.bpm)`. Select the edited captions before painting the old text. For Skyline keep its original geometry and suppress only Classic labels on edited frames. Use this pure scene function for edited Skyline.

```ts
export function skylineScene(frame:number) {
  return [0,75,177,267,348].findLastIndex(start=>frame>=start)
}
```

- [ ] Prevent stale weekend or streak illustrations in personal scenes. For example, light seven Arcade steps for seven guest changes when there are seven. Use decorative shapes without a numeric scale for values too large to draw. Use a neutral equalizer in Rally when a weekly breakdown is unavailable. Keep the real active-day calendar and final total in both paths.
- [ ] Test all six eligible scripts in six styles for long lines and replay. Decode one personal MP4 per style and the unedited Classic. Compare the encoded frame to preview at each scene midpoint and verify the exact selected AAC. Re-run change-during-load and cancellation tests. Commit the listed paths with `feat: render approved personal stories in every style`.

### Task 6 — Six cuts in Skyline colors

**Goal:** Keep the original Skyline film. Give five other cuts distinct machines, motion and music in the same palette.

**Files:** Update `src/story/styles.ts`, `src/story/draw.ts`, `src/story/theme.ts`, `src/story/render.ts`, `src/story/transcript.ts`, `src/story/templates/stage.ts`, `src/story/templates/orbit.ts`, `src/ui/Review.astro`, `src/ui/review.ts`, `src/ui/player.ts`, `src/export/mp4.ts`, `scripts/artwork.ts`, `scripts/music/render.ts`, `scripts/music/scores.ts`, `scripts/inspect-audio.ts`, `DESIGN.md` and `docs/agents/video.md`. Create `src/story/templates/circuit.ts`, `src/story/templates/radar.ts`, `src/story/templates/terminal.ts` and `src/story/templates/merge.ts`. Refresh `public/posters/` and add `public/music/radar.m4a` and `public/music/weekend.m4a`. Create `src/story/templates/weekend.ts`. With the new selection approved, retire `src/story/templates/rally.ts`, `src/story/templates/bloom.ts`, `src/story/templates/arcade.ts` and `src/story/templates/vinyl.ts` from the new build. Test `tests/unit/story.test.ts`, `tests/e2e/preview.spec.ts`, `tests/e2e/styles.spec.ts`, `tests/e2e/personal.spec.ts`, `tests/media/share.spec.ts` and `tests/media/export.spec.ts`.

**Acceptance Criteria:**

- [ ] The six choices use the shared visual system. Skyline Classic matches the previous render on the same machine. All animated counts come from the selected calendar or verified facts.
- [ ] Every original track remains selectable. Radar adds its own score. Preview and export use the same track, beat clock and captions for every selection.
- [ ] Sparse data, a complete leap year and oversize counts remain readable. A viewer can identify the reveal with the sound muted.

**Verify:** `bun test tests/unit/story.test.ts && bun run music && bun run test:audio && bun run build && bun run artwork && bun run build && bun run test:e2e && bun run test:media`

**Steps:**

- [ ] Capture the Classic Skyline reference at frames 45, 135, 226, 321 and 424 using the existing example. Keep the PNGs outside Git. In `styles.spec.ts` use `/example` and check the six names, default track and custom mix. Update the Task 5 Vinyl selector to Merge as part of this catalog change. Confirm the current catalog fails. Add this regression to the story tests for the weekday boundary.

```ts
test('keeps Sunday counts with Sunday when Radar starts on Monday', () => {
  const sundayFirst = [1,2,3,4,9,5,6]
  expect(mondayFirst(sundayFirst)).toEqual([2,3,4,9,5,6,1])
  expect(sundayFirst[0]).toBe(1)
})
test('a remix preserves the selected track when reopened', () => {
  const {style,track}=selection('#circuit/vinyl')
  expect(style.name).toBe('Circuit')
  expect(audioPath(track)).toBe('/music/vinyl.m4a')
  expect(selection('#radar').track).toBe('radar')
})
```

- [ ] Split track IDs from visual IDs in `styles.ts`. Move the existing track name, genre and BPM into one music table. Change `scores` to `Record<SongId, (s:Synth)=>void>`. Iterate over that table for the music renderer, audio inspector and player. Keep all six original audio IDs, the new `radar` and `weekend` IDs and the existing effects option. Use the visual default only when no song was selected. Derive the active track BPM for the shared edited clock. Keep classic Skyline timing fixed. Test loading a mix in a new tab.

```ts
export const defaultSong = {
  skyline:'skyline', circuit:'rally', radar:'radar',
  terminal:'arcade', merge:'vinyl', orbit:'orbit',
} as const
export type StyleId = keyof typeof defaultSong
export type SongId = (typeof defaultSong)[StyleId] | 'bloom' | 'weekend'
export type Soundtrack = SongId | 'effects'
export function mondayFirst(bins: readonly number[]) {
  return [...bins.slice(1),bins[0]!]
}
```

- [ ] Derive `Style` from the new visual catalog. Keep a single `StyleId` declaration. Export `mondayFirst` from `radar.ts`. Validate the hash against the two catalogs separately. Use `defaultSong[style.id]` in `selection`, `mixHash` and the player. Pass the selected tempo to both renderer calls. Use the style’s original tempo for effects. Treat the fixed Skyline clock as an explicit exception in both paths. Keep style and track codes out of private review URLs.
- [ ] Use the [six-cut brief](../specs/2026-12-17-personal-stories.md#one-visual-family) and the local synthetic reference kit if available. Run `bash study.sh proof` from the kit. Recreate the drawings in the existing Canvas renderer. Reuse the small drawing helpers in `stage.ts` and the beat clock in `shot`. Keep dependencies, browser encoder and approved Skyline path intact. The local study runner and its example conditions are outside production.
- [ ] Keep the green branch, date and progress line at the original Skyline positions. Use `theme.background`, `theme.ink`, `theme.gray`, `theme.bright` and `theme.mint`. Reserve `#238636` and `#3fb950` for traces and depth. Draw a dark gradient behind text. Pause until the viewer starts playback. Never encode a fact with color alone. Test contrast at rest and at the brightest point of the reveal.
- [ ] Circuit uses a rotating isometric chip and a square array of lights. Radar lays out actual weekday bins, scans them and highlights the winning sector. Terminal lights segments on a phosphor monitor. Merge connects two cables with a ring of common changes. Orbit rotates a Fibonacci sphere with one data point per item. Hide the far hemisphere. Avoid maps or invented destinations. Use the active-day calendar for the anchor and a nonnumeric ending for these five cuts.
- [ ] Keep the visual count separate from decorative elements. For example, derive the layout for Circuit from the larger count. Use a continuous glow for over-capacity totals. Never truncate a number or suggest that a capped number of dots is the true count.

```ts
export function gridFor(before:number,after:number) {
  const n=Math.max(before,after)
  if (n===0 || n>400) return null
  const columns=Math.ceil(Math.sqrt(n))
  return {columns,rows:Math.ceil(n/columns)}
}
```

- [ ] Use the actual comparison for Breakout and Guest. A zero lights no cells. For Radar, show weekday labels only for seven verified bins. For other stories animate an unnumbered scan. For Terminal, show the matching family initials only when the script provides them. For Merge, show paired initials and the true intersection only on Duet. A neutral branch icon works for other scripts. Keep identifiers and captions together in the selected edit. Never parse numbers from text.
- [ ] Add Sweep to `scores.ts` using the project synth. Compose 32 beats at 128 BPM. Accent beats 6, 12, 19 and 25. With scan angle `2π × (beat × 0.24 − 0.215)`, ping on `(0.215 + k) / 0.24` for nonnegative integers before beat 31. Render at 48 kHz with the existing mastering script. Use the default track for exact ping synchronization. The score and its production settings are reproducible from the local study.
- [ ] For Weekend offer the recommended mixed cut in the story group. Keep six manual styles. Set `edit.mixed` only for the recommended cut. Selecting any manual style clears this flag. Opening the recommended cut sets the track to Call Back. A soundtrack change keeps the mix. Preserve the previous manual settings when returning to Classic. Keep the edit and its selections local.
- [ ] Follow the 128 BPM cues from the synthetic Weekend study. Use a terminal question mark, the real calendar on a chip, one radar slot per complete weekend, paired sockets labeled SAT and SUN and the Skyline finale. Show a light for each weekend active on both dates, switching to a continuous texture if marks would overlap. The weekday bins are not weekend slots. Reuse a parameterized finale from `draw.ts` with the local answer. Suppress the preceding streak overlay in the mixed cut. Frames 343–366 must never show the old streak text. In production, pass caption data explicitly. Keep the study’s source generation outside the application.
- [ ] Score Call Back with the existing synth. Use the ascending glass motif over the terminal, a chip arpeggio from beat 6, radar pings between beats 12 and 19, a short break and a descending response at beat 25. Check the dry mix and AAC. Test the local question and answer without any writing request.

- [ ] Generate public art only from `exampleDays()`. Inspect default and custom tracks. Test both seek directions, the last encoded frame, counts 0, 1, 400 and 401, and the Thursday sector from a Sunday-first fixture. Recheck all five midpoints of Classic Skyline. Keep the older files in Git history and private preview folders. Commit explicit sources, generated public assets, tests and guides with `feat: give the six stories a shared GitHub palette`.


### Task 7 — Guarded writing endpoint

**Goal:** Request alternative final lines from one fixed OpenRouter model while keeping identity, numbers and user text on the device.

**Files:** Create `src/story/cues.ts`, `src/server/ending.ts`, `src/pages/api/ending.ts` and `tests/unit/ending.test.ts`. Modify `cloudflare.config.ts` and `docs/agents/release.md`. Reuse `src/server/http.ts` and `src/calendar/validate.ts`.

**Acceptance Criteria:**

- [ ] A disabled key, invalid body, wrong origin, over-limit request or free text causes no provider charge. A valid request can make one call. No retries or provider switching.
- [ ] Only enumerated cues reach the provider. Malformed content, unsupported claims, empty lines and overlong output cannot become approved copy.
- [ ] No private input, token, provider response or raw exception enters analytics, logs or a browser bundle. Local builds and CI need no secret.

**Verify:** `bun test tests/unit/ending.test.ts && bun run typecheck && bun run build`

**Steps:**

- [ ] Use a stub transport in unit tests. Import `readCue` from `cues.ts` and `readEndings` from `ending.ts`. Start with the following cases. Confirm a failure before writing the modules.

```ts
test('only exact catalog choices can reach the author', () => {
  const good = {style:'terminal',angle:'repair'}
  expect(readCue(good)).toEqual(good)
  expect(readCue({...good,login:'sample'})).toBeNull()
  expect(readCue({...good,angle:'constructor'})).toBeNull()
  expect(readCue({...good,style:'a free prompt'})).toBeNull()
  expect(readCue({style:['terminal'],angle:'repair'})).toBeNull()
})
test('one sound line survives two unsupported claims', () => {
  const lines = {warm:'I fixed 90 bugs.',wry:'Every Friday!',odd:'The key filed a complaint.'}
  expect(readEndings(lines)).toEqual(['The key filed a complaint.'])
  expect(readEndings({...lines,notes:'untrusted'})).toEqual([])
  expect(readEndings({warm:'',wry:'https://example.com',odd:'<b>unsafe</b>'})).toEqual([])
})
```

- [ ] Keep a single shared, immutable map used by the request preview and the Worker. Import `isRecord`, `StyleId` and `Angle`. Do not put the provider client or secret in the shared module. A user-selected style determines the prop. An eligible story determines the pattern. An input cannot override either string.

```ts
export const images = {
  skyline:'green windows lighting up in a city',
  circuit:'a socket lighting up on a chip',
  radar:'a bright blip on a radar screen',
  terminal:'a worn key on a keyboard',
  merge:'plugs and sockets that click together',
  orbit:'satellites moving around a globe',
} as const satisfies Record<StyleId,string>
type WritableAngle=Exclude<Angle['kind'],'weekend'>
export const beats = {
  breakout:['file_type_became_common','quiet_start_then_big_presence'],
  guest:['new_visible_file_type','absent_in_prior_window'],
  repair:['many_titles_marked_fix','same_weekday_keeps_returning'],
  duet:['file_types_appear_together','a_shared_change'],
  reach:['merged_changes','many_different_projects'],
} as const satisfies Record<WritableAngle,readonly [string,string]>
export type Cue = { style:StyleId, angle:WritableAngle }
export function readCue(value:unknown):Cue|null {
  if (!isRecord(value) || Object.keys(value).length!==2) return null
  const {style,angle}=value
  if (typeof style!=='string' || !Object.hasOwn(images,style) ||
      typeof angle!=='string' || !Object.hasOwn(beats,angle)) return null
  return {style:style as StyleId,angle:angle as WritableAngle}
}
export function previewCue({style,angle}:Cue) {
  const [beat,twist]=beats[angle]
  return {style,beat,twist,image:images[style]}
}
```

- [ ] In `ending.ts` set `system` to the exact `machines` instructions in the [trial protocol](../../research/2026-12-17-story-bench/protocol.json). Keep them as a server string. Do not ship the logs. Add a synthetic request capture test comparing the second message with `previewCue`. Compare its keys against the four approved fields. Confirm the fixed destination `https://openrouter.ai/api/v1/chat/completions`. Use this body.

```ts
function writingRequest(cue:Cue) {
  const schema={
    type:'object',
    properties:{warm:{type:'string'},wry:{type:'string'},odd:{type:'string'}},
    required:['warm','wry','odd'],additionalProperties:false,
  }
  return {
    model:'openai/gpt-6-luna',
    messages:[
      {role:'system',content:system},
      {role:'user',content:JSON.stringify(previewCue(cue))},
    ],
    response_format:{type:'json_schema',json_schema:{name:'recap',strict:true,schema}},
    provider:{
      data_collection:'deny',zdr:true,require_parameters:true,allow_fallbacks:false,
      max_price:{prompt:0.13,completion:0.65},
    },
    max_tokens:320,reasoning:{effort:'none',exclude:true},stream:false,
  }
}
```

- [ ] POST JSON using a server-only Bearer header, `redirect:'error'`, an abort signal linked to the request and a three-second timeout. Do not forward the incoming request headers. Turn off provider fallback for the pilot. This adds a routing constraint beyond the experiment. A timeout can still be billable. Return a small generic error on transport failure, refusal or invalid JSON.
- [ ] Validate the provider envelope. Require a successful response, exactly one choice with `finish_reason === 'stop'` and a string at `message.content`. Parse that string once. Require `isRecord(value)`, the exact sorted keys `odd,warm,wry` and string values. Use the following filter and the recorded English exclusion list for individual lines. Preserve tone order and deduplicate with a Set. The lexical screen cannot establish truth. The viewer must still select a suggestion.

```ts
const forbidden = /\b(one|two|three|four|five|six|seven|eight|nine|ten|half|never|always|every|all|first|last|zero|most|everywhere|everybody|once|twice|hours?|morning|midnight|nights?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?|january|february|march|april|may|june|july|august|september|october|november|december|learned|solved|bugs?|ships?|shipped|slept|sleep|insomnia|dollars?|again)\b/i
function acceptable(s:string) {
  return s.length>0 && s.length<=27 && s.split(/\s+/).length<=5 &&
    /[a-z]/i.test(s) && /^[A-Za-z ’'“”!?.,…—–-]+$/.test(s) &&
    !/[a-z]\.[a-z]/i.test(s) && !forbidden.test(s)
}
export function readEndings(value:unknown) {
  if (!isRecord(value) || Object.keys(value).sort().join()!=='odd,warm,wry') return []
  const lines=[value.warm,value.wry,value.odd]
  if (!lines.every((s):s is string=>typeof s==='string')) return []
  return [...new Set(lines.map(s=>s.trim()).filter(acceptable))]
}
```

- [ ] Test the stricter punctuation rule against all scored responses offline. The draft check retained at least one suggestion for the same 88 of 96 scored requests. It reduced eligible lines from 211 to 210. Check the impact on false rejections. Test rejection of numbers, date words, URLs, markup and handles. Free text can still make unsupported claims. Include a manual review before selection. Never automatically display model text inside the movie. Test a malformed 200, 429, timeout, duplicate suggestions, empty list, a valid response and a response with additional fields.
- [ ] Add a separate `ENDING_LIMIT` binding. Use a separate namespace per environment, proposed 87045 for production and 87046 for staging. Confirm availability in the target account before a deployment. Set three calls per minute per connecting IP. Add `OPENROUTER_API_KEY: bindings.secret()` only to an explicitly enabled deployment. Keep the default disabled. In the Astro route use `prerender = false`. Reuse `readPost` for exact origin, JSON and the 1,024-byte bound. Apply `readCue` before charging the limiter. Return `reply` with status 400 for invalid input, 503 for disabled, 429 with Retry-After 60 for rate limit, 502 for unavailable suggestions or 200 with `{lines}`. Use private no-store in every response. Never log the body.
- [ ] Keep a disabled build operational with no binding. In unit tests use a fake secret and a fake fetch. Capture only the test JSON body. Confirm the host, no redirects, exact prompt and no forwarding of IP, cookies or user-agent. No credential belongs in a fixture.
- [ ] Document the release preconditions. Use a dedicated project key with a hard budget. Check routing limits, retention settings and the safety retention exception. Verify the current model ID and supported parameters again. A provider price change or absent eligible route must leave the film usable. Never reuse the operator’s home key. No live key creation or deployment in this task. Commit the listed files with `feat: bound optional story endings to approved cues`.


### Task 8 — Consent, suggestions and cancellation

**Goal:** Make the optional writing request visible and reversible. Protect a finished local edit if the service fails.

**Files:** Modify `src/ui/Review.astro`, `src/ui/review.ts`, `src/styles/global.css`, `src/pages/privacy.astro`, `src/pages/how-it-works.astro` and `docs/agents/analytics.md`. Create `src/ui/endings.ts`. Test `tests/e2e/personal.spec.ts` and `tests/media/export.spec.ts`.

**Acceptance Criteria:**

- [ ] Previewing a request sends nothing. Only an explicit Send action posts the two codes to the same origin. The UI explains the exact expanded provider payload.
- [ ] No paid request follows replay, save, cancellation, changing style or track, a keyboard focus event or switching back to a previous selection.
- [ ] The chosen ending appears in playback, transcript and export. Declining, changing the story and leaving the page prevent stale responses. Private review generates no PostHog events.

**Verify:** `PUBLIC_ENDINGS=true bun run build && PUBLIC_ENDINGS=true bun run test:e2e && PUBLIC_ENDINGS=true bun run test:media && bun run build`

**Steps:**

- [ ] Extract the synthetic import setup from Task 5 into `openPersonal(page)` in the same test file. Use `ownerFile`, `syntheticPeriod` and `syntheticPrevious`. Render the optional UI only when `import.meta.env.PUBLIC_ENDINGS === 'true'` and an eligible detailed story is selected. Hide the service for Classic and Weekend. Neither uses the provider. Use a local flagged build with intercepted HTTP. Keep the server disabled. The build flag controls only the UI. Use a separate server-only `ENABLE_ENDINGS` flag and require the dedicated secret for any paid call. Skip only the flagged UI tests in a default build, and assert that the default build exposes no Send button. Run the test below before implementing the controls. Expect the missing button to fail.

```ts
test('shares only approved cues and applies one chosen line',async ({page})=>{
  const sent:unknown[]=[]
  await page.route('**/api/ending',async route=>{
    sent.push(route.request().postDataJSON())
    await route.fulfill({json:{lines:['The key filed a complaint.']}})
  })
  await page.route('**/api/event',()=>{throw Error('Private review emitted an event')})
  await openPersonal(page)
  await page.getByRole('radio',{name:/Guess my repair day/}).check()
  await page.getByRole('radio',{name:'Terminal'}).check()
  await page.getByRole('button',{name:'Write a different ending'}).click()
  await expect(page.getByText('a worn key on a keyboard',{exact:true})).toBeVisible()
  expect(sent).toEqual([])
  await page.getByRole('button',{name:'Send cues'}).click()
  const joke = 'The key filed a complaint.'
  await page.getByRole('radio',{name:joke,exact:true}).check()
  await expect(page.locator('#transcript')).toContainText(joke)
  await page.getByRole('radio',{name:'Classic'}).check()
  await expect(page.locator('#transcript')).not.toContainText(joke)
  expect(sent).toEqual([{style:'terminal',angle:'repair'}])
})
```

- [ ] Keep the UI inside `#customize`. Use a plain button for **Write a different ending** and a labeled panel for the cue preview. Name the destination, explain that cues can reveal patterns and show the exact four values from `previewCue`. Use **Send cues** and **Keep my ending**. Move focus back on cancel. Show the approved line first in a radio group. Build suggestions as text with `textContent`. No HTML injection, autoplay, prefetch or automatic selection.
- [ ] Use a single request controller in `endings.ts`. Call `reset` when changing story, style, file or year, when starting export, when closing the preview and on the parent abort. Disable Send while pending. The selected ending belongs to the immutable edit. Store pending suggestions only in memory. Do not remove the approved local edit when closing a panel.

```ts
let pending:AbortController|undefined
function reset() {
  pending?.abort()
  pending=undefined
}
async function suggest(cue:Cue) {
  if (pending) return
  const job=new AbortController()
  pending=job
  try {
    const response=await fetch('/api/ending',{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify(cue),signal:job.signal,credentials:'omit',referrerPolicy:'no-referrer',
    })
    if (!response.ok) throw Error('Unavailable')
    const data:unknown=await response.json()
    if (pending!==job) return
    if (!isRecord(data) || !Array.isArray(data.lines) || data.lines.length<1 ||
      data.lines.length>3 || !data.lines.every(s=>typeof s==='string' && s.length>0 && s.length<=27))
      throw Error('Invalid suggestions')
    showChoices(data.lines)
  } catch {
    if (pending===job) announce('No new ending. Your video is ready.')
  } finally {
    if (pending===job) pending=undefined
  }
}
```

- [ ] Bind `showChoices(lines:string[])` to the radios, `announce(message:string)` to a polite status and `choose` to an explicit radio change. Check the text layout before applying it. If no candidate fits, retain the existing line. A manual retry requires pressing Send again. Prevent unobserved requests and late announcements when the panel closes. Keep the user’s chosen line when changing only the song.
- [ ] Delay a response with Playwright routing and select Classic before releasing it. Confirm that the transcript remains local. Test a cancelled request, a 429, invalid data, keyboard-only selection, no secret, two saves of one edit and returning to the form. Inspect request bodies, query strings, fragments, browser storage and analytics. Check that the dialog explains the same codes the server expands.
- [ ] Update the privacy page and the explanation of imported data. State what GitHub, Cloudflare, PostHog and the selected AI route can see. Never imply that a cue is anonymous. Keep all optional private-review activity outside the public event list. Commit the listed paths with `feat: let people review and choose optional endings`.

### Task 9 — Release evidence and agent handoff

**Goal:** Verify privacy, portability, accessibility and every exported film before a separate publishing decision.

**Files:** Update `README.md`, `CONTEXT.md`, `AGENTS.md`, `docs/agents/github.md`, `docs/agents/video.md`, `docs/agents/quality.md`, `docs/agents/release.md` and `src/pages/llms.txt.ts`. Check `CLAUDE.md` still points to the agent instructions. Keep one source of truth for commands and counts.

**Acceptance Criteria:**

- [ ] A clean checkout makes a video without credentials. Both the default build and intercepted writing flow pass. No private examples, credentials or provider text enter public assets or CI traces.
- [ ] The documented platform matrix clearly separates verified platforms from untested ones. No live install link, paid pilot or publication appears without a release decision.
- [ ] The browser, media, privacy, accessibility and Lighthouse checks pass. Public documentation describes measured evidence in plain language.

**Verify:** `bun run verify && bun run test:media:webkit && git diff --check`

**Steps:**

- [ ] Refresh the documentation from the tested UI. Preserve the staging name, origin and indexing policy. Keep the main answer readable in static HTML. Update the text index and agent guides with the new command, output units, coverage rules, consent flow and synthetic examples. Explain how an agent adds one story, one visual or one tone without editing unrelated code.
- [ ] Run the following sequence in a clean checkout with the supported local toolchain. The flagged flow uses intercepted requests. The regular run restores the default build.

```sh
bun install --frozen-lockfile
bun run format
PUBLIC_ENDINGS=true bun run build
PUBLIC_ENDINGS=true bun run test:e2e
PUBLIC_ENDINGS=true bun run test:media
bun run verify
bun run test:media:webkit
git diff --check
git status -sb
```

- [ ] Validate the portable one-liner in sh, Bash, Zsh, fish and PowerShell 7. Test native executables on matching macOS, Linux and Windows targets before listing them as supported. Verify cancellation, read-only operations and private output on each. Save only the result matrix. Where unavailable, mark a combination unverified.
- [ ] Exercise a public example, a complete synthetic owner file, a restricted calendar, a leap date, a bot, a search larger than 1,000 results, a tied peak and incomplete file pages. Force bad content and cancellation at the AI boundary. Verify full calendar imports never reach a provider. Scan only explicit changed files for credentials with redaction enabled.
- [ ] Inspect all 36 story and style combinations at each scene midpoint. Include the six Classic cuts and the mixed Weekend film. Decode one MP4 per style and each soundtrack, including effects. Confirm 450 frames, 1080 × 1920, 30 fps, H.264, stereo AAC at 48 kHz, 15 seconds, selected audio and a matching final line. Include paused playback, rapid scrubbing and a slow device. Check mute, reduced motion, 320-pixel width and both phone platforms against the [video guide](../../agents/video.md).
- [ ] Apply the existing [quality checks](../../agents/quality.md). Keep each public surface readable without JavaScript. Aim for 100 across Lighthouse categories. Report actual scores by route and device. Do not lower thresholds. Check that a trusted reader can explain the two main numbers with the sound off. Use only synthetic examples for audience feedback.
- [ ] Record verified results, remaining manual platform gaps and the exact model, route and retention assumptions. Review `git diff`. Stage the named documentation changes only. Commit with `docs: document private story creation and verification`. Keep production, key setup, the final name and extension release outside this change.
