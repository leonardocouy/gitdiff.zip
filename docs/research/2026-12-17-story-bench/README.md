# What earns a place in a 15-second story?

> Historical proposal. The [current director](../../agents/director.md) uses aggregate counts to select the highlights, tone and music automatically. The browser writes the captions.

**Decision.** Keep the facts, captions for numbers, animation and music on the device. Test GPT-6 Luna as an optional writer for the last line. A person picks the line. The existing ending remains available.

This is a December 17, 2026 study. It changes no deployed behavior. See the [product brief](../../superpowers/specs/2026-12-17-personal-stories.md) and [implementation plan](../../superpowers/plans/2026-12-17-personal-stories.md).

## GitHub CLI experiments

I ran GitHub CLI 2.106.1 on macOS. All requests used the signed-in account through `gh api`. No token extraction, third-party access to GitHub or remote shell script was needed. I read only counts, identity fields needed for verification, timestamps, titles and file metadata for the study. I requested no repository source or diffs.

| Option                                                           | Observed behavior                                                                                                                                                                                             | Product decision                                                                                                                                             |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inline `gh api graphql`, 641 characters                          | One physical line, no external jq. With the generated UTC dates it returned valid calendar JSON and extra counts.                                                                                             | Offer a copy button and manual paste. A human should never have to type this.                                                                                |
| `gh api graphql --hostname github.com --input retrogh-2026.json` | 62 characters. Requires a local request document. The reply wraps the calendar under `data.viewer.y.contributionCalendar`. I extracted the payload before validation.                                         | Useful for inspecting the exact query. Only use a request file from a trusted source. GraphQL input can contain mutations.                                   |
| `gh retrogh 2026`                                                | A compiled Bun probe ran through GitHub CLI using a separate XDG data directory. It read a fixed calendar query through `GH_PATH`. The resulting file had mode 0600. A second invocation preserved its bytes. | Preferred full experience after one verified extension install. The probe was local, year-specific and unpublished. The full enrichment scan ran separately. |

I ran the first two command forms in sh, Bash, Zsh, fish and PowerShell 7.7.1 on macOS. All ten normalized results passed the application's real `importCalendar`. This tests quoting on that machine. Windows, cmd.exe, Windows PowerShell 5, Linux and native Windows file controls still need tests.

The [CLI manual](https://cli.github.com/manual/gh_api) covers typed variables, GraphQL and the embedded jq filter. The [extension installer](https://cli.github.com/manual/gh_extension_install) can pin a binary release. The [CLI dispatcher](https://github.com/cli/cli/blob/9171e63e7e6028db976bd064d9f65ce62c93d2ff/pkg/cmd/extension/manager.go#L106-L140) provides a direct path back to the host executable. The [asset matcher](https://github.com/cli/cli/blob/9171e63e7e6028db976bd064d9f65ce62c93d2ff/pkg/cmd/extension/manager.go#L292-L306) uses OS and architecture suffixes. The [data directory code](https://github.com/cli/go-gh/blob/7806604ba299ea995acbfd74cde9afddfa740d83/pkg/config/config.go#L308-L318) explains the isolated test.

## What GitHub can substantiate

I checked the live schema with `__type` and the [GraphQL reference](https://docs.github.com/en/graphql/reference). I compared signed-in viewer totals, repository groups, individual results and two separate scans. Personal figures stay outside the repository.

- **Days.** `contributionCalendar` is the calendar authority. Keep its original UTC dates. `restrictedContributionsCount` explains why category totals can be incomplete. GitHub can update today's count between reads.
- **Categories.** `totalIssueContributions` counts openings. `totalPullRequestContributions` also counts openings. `totalPullRequestReviewContributions` counts review contributions. None count bugs solved.
- **Repo language.** `commitContributionsByRepository` defaults to 25 groups. The collection can be smaller than the visible portfolio. A contribution node represents a date, and `commitCount` gives its commits. A repository's primary language describes the project now. It cannot identify a person's favorite language.
- **Merged work.** Use [merge-date search](https://docs.github.com/en/search-github/searching-on-github/searching-issues-and-pull-requests) with `author:@me is:pr is:merged merged:START..END`. The [search query](https://docs.github.com/en/graphql/reference/queries#search) returns at most 1,000 results. Split by date before following cursors. A real result included a bot under the author filter. Verify author ID, type, merge date and distinct PR ID.
- **Fix titles.** Test the title in local memory. A start-of-word search and a conventional prefix count differed. Show the rule in the fact details. A bug label, a title or a [linked issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue) alone cannot prove a repair worked.
- **File families.** Query each merged request's `files` connection and validate its total. Count one presence per family per request. No patches. Filtering Linguist to programming languages before resolving extensions classified Markdown as GCC machine descriptions. The [extension list](https://github.com/github-linguist/linguist/blob/ebda35ed17a8c60935e25f0a9845507b1417e479/lib/linguist/languages.yml) contains genuine collisions. The [full classifier](https://github.com/github-linguist/linguist/blob/ebda35ed17a8c60935e25f0a9845507b1417e479/docs/how-linguist-works.md) uses more signals. Prefer an explicit, narrow list and qualify ambiguous results.
- **Cost of detail.** Two independent two-year reads each used 138 GraphQL points in the instrumented scan. They took about 225 and 185 seconds on one busy account. Both returned the same core aggregates. The duration depends on the account and service. Offer an immediate calendar path and progress for the optional deeper read. Obey [GitHub limits](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api). Never retry by silently widening access.

## Motion and privacy checks

The private studies live outside the repository. The approved Skyline, five coordinated alternatives and the additional mixed Weekend film all use a 15-second timeline. The Weekend story needs only a validated calendar. It can be the first useful result before any optional file scan.

- All seven MP4s decoded without errors. Each has 450 H.264 frames at 1080 × 1920 and 30 fps. The audio is stereo AAC at 48 kHz. Decoded samples matched each intended score. Integrated loudness ranged from −14.7 to −14.3 LUFS.
- The mixed edit initially showed a leftover streak during the closing shot. Removing the preceding streak from the study’s closing renderer fixed the overlap. I inspected every encoded frame from 343 through 366. The original Skyline renderer stayed intact.
- The offline gallery matched the video, still, transcript and download for every option at viewport widths of 320, 375, 710, 711, 768, 930, 931 and 1,280 CSS pixels. Chrome exposed no external resource requests. A local test against `readPost` accepted the proposed same-origin POST with credentials omitted and no referrer. No paid service handled this test.
- **No actionable color findings** in the eight checked dark-mode gallery text pairs. Computed contrast was 17.39:1 for the heading, 8.50:1 for the description and separator, 9.82:1 for score and primary button, 11.24:1 for the selected option, 15.89:1 for other options and 9.73:1 for the download link. These measurements exclude text during animated fades, native controls, forced colors and actual phone displays.
- The separate study source compiled under strict TypeScript. All seven synthetic sequences produced preview strips. The Radar and Weekend studies also reproduced their respective audio files byte for byte. Their runners need the existing project dependencies. A checked-out app does not require real GitHub history to develop these visuals.
- I parsed the 28 TypeScript examples in the plan. I exercised the command, filter, classification, cue allowlist, layout limits, pair counter and 83,676 UTC date splits. The tests cover the examples. Product implementation and its acceptance tests remain pending.
- On the existing app, `bun run verify` passed 23 unit tests, 60 browser tests and seven Chromium media tests. `bun run test:media:webkit` passed seven more. All 24 Lighthouse runs scored 100 in every measured category. The maximum LCP was 1,822 ms. These are local baseline results for `107fbea`.

## Projects inspected locally

Discovery used `gh search repos --stars '>=10'`, readme and name filters, public package searches and local clones. The commit column counts non-merge commits observed in the local 2026 history. Shallow clones can undercount. No third-party implementation was copied.

| Local source at inspected revision                                                                                                     | 2026 commits seen | License observed      | What mattered                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | ----------------: | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [YourYearInCode](https://github.com/mtwn105/YourYearInCode/blob/e2638fa4a9c286a0fdfa7a0d1fba0f685eb23dd2/frontend/app/api/ai/route.ts) |                 0 | MIT                   | Closest direct match. Its GitHub recap streams OpenRouter prose with user and repo fields. The project predates the activity filter. Treat it as a historical design comparison.                                                                        |
| [RetroCode](https://github.com/RetroCode-Org/RetroCode/blob/09eef164d74b864fb3930393735f1093330a8908/src/analyzeme/stats.py)           |                22 | No root license found | Its recap computes habits locally. A [separate provider](https://github.com/RetroCode-Org/RetroCode/blob/09eef164d74b864fb3930393735f1093330a8908/src/utils/inference/_openrouter.py) supports OpenRouter. I found no dependency between the two paths. |
| [Lumen](https://github.com/jnsahaj/lumen/blob/a8447c07577a58b4d5837803e50d9d54525cf3c7/src/provider/mod.rs#L48-L69)                    |                35 | MIT                   | A Git tool isolates its OpenRouter endpoint. Keep transport and content selection separate.                                                                                                                                                             |
| [AI Wrapped](https://github.com/gulivan/ai-wrapped/blob/9ecec8a15a1412e79503dde2b3be38dbbdf38eed/README.md)                            |                35 | MIT                   | A single command connects local stats to a browser. Its OpenRouter references concern pricing.                                                                                                                                                          |
| [Jeccoman](https://github.com/Jeccoman/github-wrapped/blob/baa89d3e7bb4800441477dd57615b1c05ff12560/public/stats.js#L21-L99)           |                19 | No root license found | A related animation uses weighted project languages and local personas. Keep the denominator visible and avoid turning a sample into a claim about the whole year.                                                                                      |
| [Dru-429](https://github.com/Dru-429/github-wrapped/blob/90211452cb6cf5812b23c10291dcdcec20e402b9/lib/github.ts#L144-L149)             |                86 | No root license found | Counts repo primary languages. That metric answers a different question from files touched.                                                                                                                                                             |
| [GitStory](https://github.com/PankajKumardev/Gitstory/blob/c300441a78df810fc9ce4b2262e75906ed6910d8/services/githubService.ts)         |                13 | MIT text in LICENSE   | Useful separation of GraphQL retrieval from presentation.                                                                                                                                                                                               |

Reproduce discovery with the GitHub CLI. Inspect the returned candidates locally.

```sh
gh search repos --stars '>=10' --visibility public --match name,description,readme '"github wrapped"' '"openrouter"'
gh search repos --stars '>=10' --visibility public --match readme '"Spotify Wrapped"' '"openrouter"' commits
gh search repos --stars '>=10' --visibility public --match readme '"github wrapped"' graphql 'pushed:>=2026-01-01'
gh search code --filename package.json openrouter wrapped --json repository,path
```

## Model trial

I used the [live model catalog](https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties) to find current, interactive text models with structured output support. I tested the newest matching Flash, Haiku, DeepSeek Flash and GPT model explicitly named mini. I also tested Luna, the original V4 Flash, Flash Lite and two cheaper challengers. Batch and video routes do not match this interaction.

I ran **222 paid requests with fictional examples**, including a held-out set, a repeat and a separate visual test. Of those, 212 returned the requested object. OpenRouter reported **$0.0317797325** in total usage. No prompts included handles, repository names, source, dates, counts, titles, paths or actual user history. The key was parsed inside the test process. No real key or account response appears in these files.

| Trial    | Requests | Parsed as requested | Reported USD | What changed                                                                                                 |
| -------- | -------: | ------------------: | -----------: | ------------------------------------------------------------------------------------------------------------ |
| Director |       42 |                  41 |  0.007262077 | Pick a fact and write two lines. A model changed many fixes to half a year. Another called Sunday a weekday. |
| Single   |       42 |                  39 |  0.007774525 | Give one fact and a prop. A valid response could still be dull or too long.                                  |
| Trio     |       42 |                  42 |  0.006417745 | Ask for three tones in one request. Each suggestion can fail independently.                                  |
| Unseen   |       54 |                  48 | 0.0070360415 | Six fresh fictional cases per model. Nine models, same prompt, 320-token ceiling.                            |
| Repeat   |       24 |                  24 |  0.002729622 | Repeat all six unseen cases on the three editorial leaders and fast low-cost Qwen.                           |
| Machines |       18 |                  18 |  0.000559722 | Six new scenarios, three inexpensive finalists and the same instructions.                                    |

**Scoring.** I filtered individual lines for size, unsupported words, characters and dates. I shuffled each set and hid the model names. I scored the best remaining option per card before revealing the key. Zero means no useful option. One means understandable but generic. Two means specific, natural and ready for the story. One evaluator, six distinct held-out scenarios and no audience panel. Repeated generations do not double the variety of inputs.

| Requested model                     | Valid JSON / 6 | Eligible lines / 18 | Editorial / 12 | Median ms | USD / 1,000 calls |
| ----------------------------------- | -------------: | ------------------: | -------------: | --------: | ----------------: |
| `deepseek/deepseek-v4.1-flash-1214` |              6 |                  14 |             10 |       827 |           0.03515 |
| `openai/gpt-5.4-mini`               |              6 |                  15 |             10 |       990 |           0.35300 |
| `openai/gpt-6-luna`                 |              6 |                  13 |             10 |     1,096 |           0.04463 |
| `anthropic/claude-haiku-5.5`        |              6 |                  12 |              9 |     1,835 |           0.08388 |
| `google/gemini-3.8-flash`           |              6 |                  15 |              8 |     3,293 |           0.36963 |
| `qwen/qwen4-35b-a3b`                |              6 |                  13 |              8 |       582 |           0.02410 |
| `deepseek/deepseek-v4-flash`        |              6 |                  15 |              4 |       730 |           0.02198 |
| `google/gemini-3.5-flash-lite`      |              6 |                  15 |              4 |     1,263 |           0.17560 |
| `mistralai/mistral-5-nano`          |              0 |                   0 |              0 |     1,485 |           0.06470 |

Mistral used its output budget before delivering the object. That result applies only to this cap and reasoning configuration. A 200 response does not guarantee usable text.

### Why Luna for the pilot

| Both scored rounds       | Points / 24 | Ready cards / 12 | Eligible lines / 36 | Median ms | USD / 1,000 calls |
| ------------------------ | ----------: | ---------------: | ------------------: | --------: | ----------------: |
| GPT-6 Luna               |          21 |                9 |                  27 |     1,186 |           0.04468 |
| DeepSeek V4.1 Flash 1214 |          19 |                7 |                  31 |     1,077 |           0.03836 |
| GPT-5.4 mini             |          17 |                5 |                  30 |     1,029 |           0.35450 |
| Qwen4 35B A3B            |          15 |                5 |                  27 |       551 |           0.01838 |

Each finalist returned at least one eligible line in every scored request. Luna had the highest editorial score. DeepSeek passed more individual lines and cost about $0.006 less per thousand calls. Qwen was the fastest and cheapest finalist. Use these differences to choose a pilot. The sample is too small for a general ranking.

I would keep Luna fixed for that pilot. Avoid paid retries. If a line fails, keep the prepared local ending. A provider switch changes privacy, price and writing behavior. Repeat the comparison before switching.

### New visual direction

The first 204 calls cost $0.0312200105. After the visual direction changed, I added six different fictional prompts to the same test. Each of three inexpensive models got one attempt per prompt. The test paired each new image with a different story. It used no calendar or sample film as input. Keep these results separate from the two original rounds.

| Model                    | Points / 12 | Ready cards / 6 | Eligible lines / 18 | Median ms | USD / 1,000 calls |
| ------------------------ | ----------: | --------------: | ------------------: | --------: | ----------------: |
| GPT-6 Luna               |           8 |               3 |                  11 |   1,074.5 |           0.04505 |
| DeepSeek V4.1 Flash 1214 |           7 |               1 |                  15 |       875 |           0.03226 |
| Qwen4 35B A3B            |           3 |               0 |                  13 |     666.5 |           0.01598 |

For a recurring repair day and a worn keyboard key, Luna wrote “The key filed a complaint.” That ties the punchline to a prop. The sparse satellite story yielded no ready card from any model. Skip the paid option when the evidence is thin. The new scores support a Luna pilot. I also replayed all 96 scored responses through the stricter punctuation check in the plan. It retained 210 of 211 eligible lines. All 88 requests with at least one passing line still had one. The difference remains small and subjective.

### What to reproduce

- [Trial inputs and parameters](protocol.json) record model IDs, reasoning efforts, price ceilings in dollars per million tokens, prompts, fictional cases and the line filter. `repeat` reuses the `unseen` cases and prompt.
- [Individual observations](responses.jsonl) contain a single JSON object per request. Each object records the provider, latency, token usage, reported cost, outcome and short reply. The unseen, repeat and machines rounds add masked card IDs, accepted fields and grades.
- Use [structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs) with strict required strings, no extra properties, one system message and one JSON user message. Remove the local `id` from each scenario. For the director, constrain `pick` to supplied keys and require `aside` and `echo`. For single, require `line`. For trio, require `warm`, `wry` and `odd`. Use non-streaming calls, at most two concurrent. Set `reasoning.exclude` to true. The trials used the [minimum supported effort](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens) for each selected route.
- The [routing policy](https://openrouter.ai/docs/guides/routing/provider-selection) required parameters, data collection denied and `zdr: true`. [Safety retention settings](https://openrouter.ai/docs/guides/features/zdr) still matter. Verify the project setting for each provider before enabling user requests. Never promise unconditional zero retention.
- I measured wall time around each HTTP call, including reading the answer. Times reflect this Mac, network and provider routing. Values per thousand are the mean [reported cost](https://openrouter.ai/docs/cookbook/administration/usage-accounting) multiplied by 1,000. No markup, retry or future rate is assumed. Use a separate [budget guardrail](https://openrouter.ai/docs/guides/features/guardrails) for any deployment.

Audit results offline from this directory.

```sh
jq -s '{calls:length,parsed:map(select(.reply!=null))|length,usd:map(.usd)|add}' responses.jsonl
jq -s 'map(select(.group=="unseen" or .group=="repeat"))|group_by(.model)[]|{model:.[0].model,calls:length,points:map(.grade)|add,pricePerThousand:((map(.usd)|add)*1000/length)}' responses.jsonl
jq -s 'map(select(.group=="machines"))|group_by(.model)[]|{model:.[0].model,points:map(.grade)|add,ready:map(select(.grade==2))|length}' responses.jsonl
```

For a representative rejection, look at the weekday experiment. DeepSeek invented Tuesday even though no weekday was supplied. Its “My B-side got promoted.” survived on a different case. Luna supplied “The toolbox kept our date.” The caller must display the selected suggestion for approval. A lexical filter cannot prove truth.
