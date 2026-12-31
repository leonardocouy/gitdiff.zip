# GitHub input

Run `bun test tests/unit/{github,command,focus,import,evidence,collector,work,weekends}.test.ts`. Only synthetic data belongs in fixtures, browser traces and CI logs.

## Input methods

- **GitHub CLI** is the first tab. `src/calendar/command.ts` builds a single read-only `gh api graphql` command for the selected UTC year. The [built-in jq filter](https://cli.github.com/manual/gh_api) returns compact JSON. No external jq, remote installer or browser token is required.
- Paste the result or choose the same JSON file. `src/calendar/import.ts` validates both through the same path. The Bash and Zsh file command sets a private umask, waits for success and refuses to replace an existing file.
- **Username** sends a same-origin request to `/api/calendar`. The Worker applies a rate limit. `src/server/github.ts` reads the signed-out calendar. Match date cells to tooltip IDs, sort dates and compare their sum with the heading. Honor Retry-After on a 429. Validate the previous calendar separately. Keep only its matching totals. If that lookup fails, use the selected year alone.

Validate the year, every date, activity level, total and optional evidence before composing the film. Offer to switch to the imported year when the calendar starts on January 1 of another supported year. Recheck the same file locally. Wait for explicit submission before contacting the director. A partial year ends today in UTC. A closed year ends December 31. Public and owner views can differ. A rolling profile year can also differ from a calendar year.

## Story focus

`src/calendar/focus.ts` defines the checkbox order. All six topics start checked. Hide the comparison for 2008. Regenerate both commands whenever the selection or year changes. Clear both commands when no topics remain.

| Topic          | Extra data requested by the quick command                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| Languages      | Commit totals and counts by primary language for up to 100 repositories.                                       |
| Pull requests  | Search totals for opened PRs, merges and issues. Reuse the merge search when Fixes is selected.                |
| Code reviews   | Other authors’ PRs opened in the period that the viewer reviewed.                                              |
| Fixes          | Up to 100 merged titles, IDs, authors and merge times for local validation. Emit only counts and weekday bins. |
| Daily rhythm   | No extra fields. The current calendar supplies every date.                                                     |
| Year over year | Matching prior calendar totals and the prior counts for selected language, pull request and review groups.     |

The complete result includes the existing aggregate groups. A limited result contains `totalContributions`, compact `days` and a `scope` object. Each key identifies a requested topic. `readScope` rejects names outside this list, inconsistent prior periods, contradictory merge totals and invalid sample counts.

The creator can infer topics from a limited upload on first use. An explicit selection takes precedence. The user can narrow an existing import or add rhythm without another query. Adding missing groups requires another export. Changing focus cancels pending reads and decisions. Changing years clears the import. Keep the same rules in `tests/e2e/focus.spec.ts`.

## What each number supports

The [contribution collection](https://docs.github.com/en/graphql/reference/users#contributionscollection) supplies the dates and totals. Restricted contributions can lack category data. Never infer coding hours or impact.

Match the periods from January 1 through the same month and day. Use February 28 for the year before a leap-day cutoff. Annual comparisons require a complete prior period with activity. A zero baseline cannot support a ratio.

Short imports group visible commits by current repository language. Require at most 100 contributing repositories and a complete sum. A project can contain other languages. Show up to five named languages. A tie for first removes the favorite. A breakout must gain at least ten, double its prior count of at least three and grow in share.

The [search filters](https://docs.github.com/en/search-github/searching-on-github/searching-issues-and-pull-requests) use `created:` for openings and `merged:` for merges. The short command reports search matches. A reviewed PR here is someone else’s pull request opened in that period. The viewer may have reviewed it later. Keep this number separate from submitted reviews and calendar review contributions.

The command checks up to 100 merged results, newest by creation date first. It checks author IDs and title markers locally. Count a title once, even when several markers occur. Accept `fix:`, `hotfix:` and scoped forms such as `[ABC-12] fix(ui)!: restore focus`. Reject words such as `prefix:`. A sample cannot prove an annual total or a number of resolved bugs. Only complete Saturday–Sunday pairs count toward the weekend story.

## Detailed local collector

The optional [standalone download](http://localhost:4321/gitdiff.mjs) needs Bun and an authenticated GitHub CLI. Visitors can inspect it before running `bun gitdiff.mjs 2025`. The file needs no repository or package install. This export covers all topics. Show **Save a file or run a full scan** only with the full selection. Users can narrow the result locally.

The Vite plugin in `astro.config.ts` bundles `scripts/gh/main.ts` as readable code. The static route `src/pages/gitdiff.mjs.ts` serves the result. No server executes the collector. After changing the collector, rebuild and compare the published file with `bun build scripts/gh/main.ts --target=bun`. Use a private directory for real scans.

In the repository, use the same collector with the project command.

```sh
gh auth status
bun run calendar 2025 --details
```

Run the command in a fresh output location. The calendar is usable immediately. After scanning, select `calendar-2025-stories.json` on the same page. Omitting `--details` writes only a calendar and summary counts.

The local extension uses the same code. Test without changing an existing extension installation.

```sh
root=$(mktemp -d)
mkdir "$root/gh-gitdiff" "$root/out"
bun build --compile scripts/gh/main.ts --outfile "$root/gh-gitdiff/gh-gitdiff"
(
  export XDG_DATA_HOME="$root/data" XDG_STATE_HOME="$root/state" XDG_CACHE_HOME="$root/cache"
  cd "$root/gh-gitdiff" && gh extension install . && cd "$root/out" && gh gitdiff 2025
)
```

No hosted extension exists. Do not offer a public install command. The default page needs only GitHub CLI.

The collector verifies opening dates and author IDs for issues and pull requests. For reviews, search earlier pull requests too. Read all pages of the viewer’s reviews on other authors’ changes. Count each non-pending review by `submittedAt` in UTC. Several reviews on one change count as several submissions and one reviewed PR. Reject missing pages, duplicate IDs and mismatched authors.

The collector uses `GH_PATH` under the dispatcher. It splits searches over 1,000 matches into disjoint UTC windows. It checks author, merge date, distinct change IDs, cursors, page totals and the closing total. A known bot or another author is excluded. A missing identity or repeated change invalidates the search.

A deletion and addition can share a path. Detect repeated file records by change type and path. Count each supported language once per change. Keep the language list in `src/calendar/evidence.ts` and the extension map in `scripts/gh/count.ts`. Compare only languages measured in both scans. Ignore generated paths, vendored files and deleted files. Rust also requires a Rust project. Count each unordered pair once. An incomplete file list disables language claims. A failed query stops the scan and leaves the first export intact.

No file contents or diffs are requested. The collector discards paths, IDs and titles after counting. Both files use exclusive creation with mode 0600 on POSIX. Keep exports out of source control. Inspect only aggregates. A successful shell check on macOS does not prove Windows ACL or native console behavior.

For the separate numeric request that selects the film, see [the director](director.md).
