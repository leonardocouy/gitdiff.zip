# GitHub Wrapped Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers-extended-cc:subagent-driven-development (recommended) or superpowers-extended-cc:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a person turn a GitHub username and year into the approved 15-second vertical MP4, ready to save or share on a phone.

**Architecture:** One Astro application serves static pages and one on-demand Cloudflare Worker endpoint. The browser turns a validated calendar into a story, draws the preview and encodes the same frames for export. No database, queue or stored videos.

**Tech Stack:** Bun, Astro, Cloudflare Workers with `bunx cf`, strict TypeScript, native HTML and CSS, Canvas 2D, WebCodecs, Mediabunny.

**Spec:** [Product and motion brief](../../../DESIGN.md) · [Execution checklist](./2026-12-17-github-wrapped.md.tasks.json)

## Global Constraints

**User decisions (already made):**

- Use the approved film as the visual and motion reference. Explain the effort to friends who have never used GitHub.
- Keep `github-wrapped` as the repository name. Decide the public name later.
- Use Astro, Bun and Cloudflare. Run Cloudflare commands through `bunx cf`.
- Borrow engineering practices from the recent site. Exclude its CMS, PostgreSQL, page layouts and marketing content.
- Make development predictable for agents. Prioritize phone readability, Lighthouse, accessibility and search visibility.

**Proposed defaults.** Start without sign-in. Query only what an independent, public-only GitHub identity can see. Offer a local calendar import for people whose own view differs. The original account snapshot recorded 9,359 restricted contributions. A public lookup may give a very different film. Compare sources before claiming parity. Keep exact personal data in ignored local files. Ship English copy first.

**First release decision.** Prove the video on a physical iPhone and Android phone before building out the site. If H.264 export fails on the target devices, revisit the render architecture with the owner. The alternative would send the aggregate calendar to a separately priced Cloudflare Container running a renderer. That changes both cost and privacy. Keep it outside this plan. [Worker limits](https://developers.cloudflare.com/workers/platform/limits/) · [Containers](https://developers.cloudflare.com/containers/)

## Review Focus

1. Hidden activity or a private profile could look like a year of inactivity. Explain the source and offer local import. Tasks 3–5.
2. Leap years, 54-column calendars, UTC offsets and incomplete years can shift dates or crop December. Tasks 2–4.
3. Sparse activity, odd weekend counts, large totals and tied streaks can break the original animation. Tasks 2–3.
4. A phone can play a preview yet fail to encode, save or share the file. Tasks 2 and 5.
5. A fast home page can hide a slow generator or expose individual results to crawlers. Tasks 5–7.

---

## Product path

```text
username + year → POST /api/calendar → GitHub GraphQL → validated dates
local JSON import ─────────────────────────────────────→ validated dates
                         ↓
              calendar statistics → story beats → draw(frame)
                                       ↙              ↘
                         accessible review          MP4 file
                                                 save / share
```

The page explains the unit of work before visitors submit anything. An example plays on demand with synthetic data. The summary, preview and video share one model. No public permalink is required.

## What the research changed

| Local source at review | Apply here |
| --- | --- |
| Emerasite · ac40512 | Reuse the shape of its Bun commands, production preview runner, Playwright/axe checks, Docker health check, decision records and one-line Claude import. Keep the toolchain independent of that project. |
| [BryanHogan](https://github.com/BryanHogan/astro-starter-template/tree/c6210d3) · MIT | Centralize name, origin, locale and metadata in one module. Borrow its concise setup guide. Supply our own verification. |
| [rock8-cloud](https://github.com/rock8-cloud/astro-emdash-marketing-page/tree/d00c068) · MIT | Give agents a path map, one lockfile and explicit environment boundaries. Keep the useful Docker workflow. |
| [pardonned](https://github.com/luther-io/pardonned/tree/97837d9) · CC0 | Define domain terms, nearby decision records, fixture-driven tests and separate checks from release. |
| [hackerjobs](https://github.com/flaviaouyang/hackerjobs/tree/c37462a) · MIT | Keep the interactive surface small. Build canonical URLs, Open Graph and JSON-LD in the shared layout. Its checkout has no root agent guide. |
| [Astro Cloudflare starter](https://github.com/milzamsz/astro-cloudflare-starter/tree/bc8e9df) · MIT | Keep the design contract and automated checks. A component registry adds little to a single form. |
| [neat-run/wrapped](https://github.com/neat-run/wrapped/tree/3ee3a32) · MIT | Its viewer-based GraphQL queries reveal why authorization affects totals. The last commit was in 2023. Use the current GitHub schema. |
| [Mediabunny procedural example](https://github.com/Vanilagy/mediabunny/tree/b984163/examples/procedural-generation) · MPL-2.0 | Encode a frame at an explicit timestamp and await the encoder. Use the published library and record third-party notices. |

All repositories were inspected from local clones. The [Astro docs checkout](https://github.com/withastro/docs/tree/e766301) covers `guides/deploy/cloudflare.mdx`, `guides/integrations-guide/cloudflare.mdx`, `guides/on-demand-rendering.mdx` and `recipes/bun.mdx` under `src/content/docs/en/`. Refresh with a new shallow clone in a temporary directory when versions change.

## Version and feasibility record · 2026-12-17

- In a scratch project, Bun 1.4.5 and Node 26.14.0 ran Astro 7.5.2, @astrojs/cloudflare 15.0.0, @astrojs/sitemap 3.7.8 and cf 1.1.0. The type check passed, the build generated a sitemap and the preview served static HTML and a POST route. `bunx cf deploy --prebuilt --dry-run` listed only ASSETS after disabling sessions. The smoke Worker omitted the future GitHub secret and rate limiter. [Astro adapter](https://docs.astro.build/en/guides/integrations-guide/cloudflare/) · [Cloudflare CLI](https://developers.cloudflare.com/cf/projects/)
- @astrojs/check 0.9.12 declares TypeScript 5 or 6. Use the tested 6.0.3. The registry's 7.0.2 falls outside that range. The native Astro content mapper targets 7.1+. Retest when stable support lands. [Checker manifest](https://registry.npmjs.org/@astrojs/check/0.9.12) · [Mapper](https://www.npmjs.com/package/@astrojs/ts-content-mapper)
- Registry candidates include Mediabunny 1.66.8, Oxlint 1.98.0, Oxfmt 0.83.0, Playwright 1.66.0, axe Playwright 4.14.1 and Lighthouse 13.9.0. Verify them together at implementation. Check current stable tags, peer ranges and Node engines before pinning. Use frozen installs in CI. Group related update PRs weekly and run the same checks. Record any version exception and its removal condition.
- The scratch project proves the build path. Browser encoding, source visibility, physical phones, full-site scores and a live deployment still require the checks below.

## File ownership

| Path | Responsibility |
| --- | --- |
| `src/pages/`, `src/layouts/` | Static public documents, shared metadata, one POST boundary |
| `src/server/github.ts` | Fixed upstream query and upstream errors. The credential lives only on the server. |
| `src/calendar/` | Validate inputs once, compute dates and facts without I/O |
| `src/story/` | Build the narrative, fit the layout, draw a requested frame |
| `src/export/` | Check codecs, mux, cancel, clean up and return a File |
| `src/ui/`, `src/styles/` | Native form, review controls, focus and accessible status |
| `tests/`, `scripts/` | Synthetic fixtures, browser checks, media inspection and release checks |
| `docs/agents/`, `docs/adr/` | Targeted procedures and decisions. Keep global instructions short. |

## Delivery order

Build an export proof before investing in the full interface. A task ends with observable evidence and one reviewable change. The verification commands below belong to the future implementation. The planning checkout contains documents only.

### Task 1 · Reproducible Astro and Worker foundation

**Goal:** A fresh checkout runs without personal credentials on the host or in Docker.

**Files:** `package.json`, `bun.lock`, `.bun-version`, `.node-version`, `astro.config.ts`, `cloudflare.config.ts`, `tsconfig.json`, `.oxfmtrc.json`, `oxlint.config.ts`, `.env.example`, `.dockerignore`, `Dockerfile`, `compose.yaml`, `src/pages/index.astro`, `src/config/site.ts`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, `docs/agents/development.md`

**Acceptance Criteria:**

- [ ] A clean frozen install serves the app locally. Compose reaches a healthy state and responds on port 4321.
- [ ] The Worker dry run lists only ASSETS at this stage. The app builds with no live credentials.

**Verify:** `bun run check && bunx cf deploy --prebuilt --dry-run` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Start with one package, ESM, strict Astro TS, Bun scripts and local cf. Pin Node and Bun in Docker and CI. Use a Debian base with libc++ for workerd. Keep Linux dependencies in a separate volume. Check the root URL for health.
- [ ] Keep the public origin configurable. Allow a local test origin in development. Require an explicit public origin in release builds. Use Astro's default static rendering and the following tested adapter settings.

```ts
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import sitemap from '@astrojs/sitemap'

export default defineConfig({
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  session: false,
  adapter: cloudflare({ imageService: 'compile' }),
  integrations: [sitemap()],
})
```

- [ ] Use `cloudflare.config.ts` with `defineConfig` from `cf/config`, entrypoint `@astrojs/cloudflare/entrypoints/server`, separate deployment names and an explicit compatibility date. Keep `.env*` and `.dev.vars*` ignored except examples. Exclude `.reference/` from Docker and CI.
- [ ] Make `check` run Oxfmt check, Oxlint, Astro check, available unit tests and build. Document `bun install --frozen-lockfile`, `bun run dev`, `docker compose up --build --wait` and `curl -fsS http://localhost:4321/`. Test on clean host and container installs separately.
- [ ] Put purpose, invariants, paths by task, smallest useful commands, verification and release boundaries in AGENTS.md. CLAUDE.md contains only `@AGENTS.md`. README leads with one successful local run. CONTEXT.md defines a visible contribution, active date, cutoff, run, frame and export.

---

### Task 2 · Prove the approved movie on phones

**Goal:** Render the full film from a deterministic fixture and save a playable MP4 before building the rest of the product.

**Files:** `src/story/draw.ts`, `src/story/theme.ts`, `src/story/timeline.ts`, `src/export/mp4.ts`, `src/pages/example.astro`, `tests/fixtures/story.ts`, `tests/media/export.spec.ts`, `scripts/inspect-video.ts`, `docs/adr/0001-rendering.md`, `docs/agents/video.md`

**Acceptance Criteria:**

- [ ] The saved video decodes 450 H.264 frames in 15 seconds at 1080 × 1920 with the fixed AAC soundtrack.
- [ ] A physical iPhone and Android phone can preview, export, save and reopen the result. Capture model, OS, browser, duration, peak memory where available and any interruption.
- [ ] The reference case matches the approved text, positions, transformations and audio cue times. Visual comparison covers the start, each transition and final hold.

**Verify:** `bun run test:media` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Make the media test fail on a wrong duration or missing soundtrack. Capture the approved frames at 0, 1.5, 2.7, 5, 6.25, 7.9, 9.18, 10.7, 11.87, 12.6 and 14.6 seconds locally. Use a synthetic model for tracked screenshots. Never publish the original film as the demo.
- [ ] Port the original pure drawing math to `drawFrame(context, story, frame)`. Derive time from the frame index. Use the same 1080 × 1920 coordinates for preview and export. Await both fonts before frame zero. Honor the movement boundaries in DESIGN.md. The reference timeline is the motion source. HyperFrames is unnecessary in the deployed app.
- [ ] Probe AVC encoding for the actual resolution, frame rate and bitrate. Lazy-load Mediabunny on export. Use `Mp4OutputFormat`, `BufferTarget` and `CanvasSource`. Use one cleared audio mix for all 15-second films. Read its AAC packets with `EncodedPacketSink`, preserve decoder configuration, timing and priming, and mux with `EncodedAudioPacketSource`. Check audio sync after decoding. This avoids requiring AAC encoding on the phone. [Writing files](https://mediabunny.dev/guide/writing-media-files) · [Codec support](https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder/isConfigSupported_static)

```ts
// Inside the export loop after output.start()
for (let frame = 0; frame < 450; frame++) {
  signal.throwIfAborted()
  drawFrame(context, story, frame)
  await videoSource.add(frame / 30, 1 / 30)
}
videoSource.close()
```

- [ ] Keep one working canvas. Release the encoder, object URLs and buffers on cancellation, failure or replacement. Test cancel at frame 100, backgrounding and a second export. A failed encode retains the review and gives a retry action. Document whether a worker improves measured responsiveness before adding one.
- [ ] Have `test:media` generate a fixture export, inspect it with ffprobe and decode with `ffmpeg -v error -xerror -i output.mp4 -f null -`. Compare reference frames at phone size. Verify playback with sound on both devices. Record real results in the ADR. Block a mobile-ready claim if a target cannot export.

---

### Task 3 · Calendar facts and adaptive storytelling

**Goal:** Produce accurate, readable scenes for every supported calendar.

**Files:** `src/calendar/validate.ts`, `src/calendar/summarize.ts`, `src/story/compose.ts`, `src/story/draw.ts`, `tests/unit/calendar.test.ts`, `tests/unit/story.test.ts`, `tests/fixtures/calendar.ts`

**Acceptance Criteria:**

- [ ] The reference yields 309 active dates, 34 Saturdays, 30 Sundays, 67 consecutive dates and 9,643 contributions through December 17.
- [ ] Synthetic partial, leap, 54-week-column, sparse and dense years preserve every date. Empty years show a useful action. The final text fits at every tested length.

**Verify:** `bun test tests/unit/calendar.test.ts tests/unit/story.test.ts` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Define input as inclusive date range and ordered days with ISO date, nonnegative safe integer count and level 0–4. Reject missing, repeated, impossible or out-of-range dates, inconsistent totals and invalid levels. Validate the upstream and local formats at their boundaries. Keep the summary deterministic.
- [ ] Start with an observable weekend and year-boundary test.

```ts
import { expect, test } from 'bun:test'
import { summarize } from '../../src/calendar/summarize'

test('a Sunday gap ends the Saturday run', () => {
  const facts = summarize([
    { date: '2026-01-01', count: 0, level: 0 },
    { date: '2026-01-02', count: 2, level: 1 },
    { date: '2026-01-03', count: 8, level: 3 },
    { date: '2026-01-04', count: 0, level: 0 },
  ])
  expect(facts).toMatchObject({ active: 2, total: 10, saturdays: 1,
    sundays: 0, currentRun: 0, longestRun: 2 })
})
```

- [ ] Derive weekdays from UTC calendar keys. Keep previous years frozen at December 31. Test Jan 1, leap day, 2000's 54 week columns as a layout case, the actual 2028 leap-year shape, multiple ties, no level-four tile, odd counts, no weekends, a single activity and a whole year of daily activity. Test with two local timezone settings.
- [ ] Compose the rules from DESIGN.md. Adapt the prototype's fixed 17 columns, hard-coded date labels, even row splits and fixed 67-cell transition. Fit the longest labels, run and skyline with real measurements. Bind review text and video to one set of facts.

---

### Task 4 · Public GitHub lookup and local import

**Goal:** Support username lookup and an accurate owner-controlled path for restricted activity.

**Files:** `src/pages/api/calendar.ts`, `src/server/github.ts`, `src/calendar/import.ts`, `scripts/export-calendar.ts`, `cloudflare.config.ts`, `tests/unit/github.test.ts`, `tests/unit/import.test.ts`, `docs/adr/0002-visibility.md`, `docs/agents/github.md`

**Acceptance Criteria:**

- [ ] Public results match a signed-out control for both shown and hidden private counts. The service credential cannot reveal extra activity.
- [ ] Importing an aggregate file makes zero network requests with its contents. Malformed imports, HTTP 200 with GraphQL errors, missing profiles and rate limits never become fake empty years.

**Verify:** `bun test tests/unit/github.test.ts tests/unit/import.test.ts` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Prove public visibility first. Use a dedicated, least-privileged GitHub identity with zero access to private repositories. Check one public account, an owner who displays restricted counts and an owner who hides them. Compare date totals against the signed-out profile and independently against the owner's export. Keep the service identity out of results if its own view is privileged. [GitHub visibility](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile) · [Authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql)
- [ ] Implement a same-origin POST with `export const prerender = false`. Trim the login and one leading @. Reject malformed requests, future years and invalid names before upstream I/O. Use a fixed query and variables. Use Jan 1 00:00:00Z through Dec 31 23:59:59Z or the current UTC cutoff.

```graphql
query Calendar($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}
```

- [ ] Keep credentials in server-only bindings. Set `Cache-Control: private, no-store`. Never log request bodies, upstream errors with personal details or secrets. Limit lookup traffic with a Cloudflare rate limiter. Respect upstream retry times, bound request duration and return distinct invalid, unavailable, missing and rate-limited responses. [Rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [ ] Offer a documented `gh api graphql` export using `viewer` and the same calendar fields. Accept aggregate JSON up to 256 KiB locally. Show the file range and source before rendering. Reject mismatched years and incomplete files. Keep imported data in memory. Test the original local file through the import path and use synthetic fixtures in CI.

---

### Task 5 · Mobile creation, review, save and share

**Goal:** Complete the username-to-video journey with a readable, accessible review.

**Files:** `src/pages/index.astro`, `src/pages/example.astro`, `src/ui/Creator.astro`, `src/ui/Review.astro`, `src/ui/creator.ts`, `src/ui/share.ts`, `src/styles/global.css`, `tests/e2e/creator.spec.ts`, `tests/e2e/accessibility.spec.ts`, `playwright.config.ts`, `scripts/with-preview.ts`

**Acceptance Criteria:**

- [ ] The full flow works at 320, 390, 768 and 1440 CSS pixels, with keyboard navigation, 200% zoom and reduced motion.
- [ ] A new input cannot export an earlier result. A cancelled share leaves the file available. An unsupported encoder keeps the summary readable.

**Verify:** `bun run test:e2e` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Follow the wireframe in DESIGN.md. Keep the form in HTML and load the player after intent. Use native controls, visible labels, one main action and an explicit Play button. Load a generated synthetic poster with fixed dimensions. Use one shared token source for CSS and canvas.
- [ ] Cover invalid input, visible empty year, timeout, retry, stale response, edit, file import, rendering progress, cancellation and ready state. Return focus to the triggering control. Announce stage changes rather than each frame. Run axe against every meaningful state.
- [ ] Create a File after export. Only show native file share if `navigator.canShare({ files: [file] })` succeeds. Invoke `navigator.share` from a fresh tap. Keep download available. Verify the saved file opens from the phone's photo or file app. [Web Share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)

```ts
// Playwright with a synthetic calendar served by the test environment
await page.goto('/')
await page.getByLabel('GitHub username').fill('octocat')
await page.getByRole('button', { name: 'Make my video' }).click()
await expect(page.getByRole('button', { name: 'Save MP4' })).toBeVisible()
await page.getByRole('button', { name: 'Change year' }).click()
await expect(page.getByLabel('Year')).toBeFocused()
```

- [ ] Test against a production build. Start an isolated preview, wait for its URL, pass BASE_URL to Playwright, and close only that preview in cleanup. Keep demo and fixture paths independent of live GitHub quota.

---

### Task 6 · Search, accessibility and performance evidence

**Goal:** Make public pages useful to readers, search engines and browsing agents before any script runs.

**Files:** `src/layouts/Base.astro`, `src/pages/how-it-works.astro`, `src/pages/privacy.astro`, `src/pages/robots.txt.ts`, `src/pages/llms.txt.ts`, `src/config/site.ts`, `scripts/lighthouse.ts`, `tests/e2e/discovery.spec.ts`, `docs/agents/quality.md`

**Acceptance Criteria:**

- [ ] Public pages expose useful HTML, canonical URLs, unique titles, social images, accurate structured data and a clean sitemap. No personal query or file data appears in crawlable output.
- [ ] Record mobile and desktop scores for all public routes. Target 100 in every enabled category. Track export separately on the two physical phones.

**Verify:** `bun run test:e2e && bun run lighthouse` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Publish concise answers about the green square, dates, private activity, file processing, device support and deletion. Use one worked example with three contributions on one date. Link to primary GitHub sources and describe actual behavior. Avoid generic SEO pages and empty profile URLs.
- [ ] Generate HTML, canonical, Open Graph, sitemap, robots and WebSite / WebApplication JSON-LD from shared metadata. Use visible facts. An optional generated llms.txt can point browsing tools to the same documents. Keep examples synthetic. Preview hosts send noindex. [Google guidance for AI search](https://developers.google.com/search/docs/appearance/ai-features)
- [ ] Run discovery checks without JavaScript. Explicitly test the initial network budget. Keep first-load JS under 30 KiB gzip and all video, encoder and example playback bytes off the initial path. Reserve layout dimensions.

```ts
const context = await browser.newContext({ javaScriptEnabled: false })
const page = await context.newPage()
await page.goto(baseURL + '/how-it-works')
await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
await expect(page.locator('main')).toContainText('contributions')
await context.close()
```

- [ ] Audit /, /example, /how-it-works and /privacy on the local production build with production indexing flags. Run three times per device. Save all reports. Propose a median performance floor of 95, require 100 for accessibility, best practices, SEO and agentic browsing, and record every gap from 100. Fail if an expected category disappears. Track LCP ≤2.5 s, CLS ≤0.1 and field INP ≤200 ms at p75 when field data exists.
- [ ] Separately test muted comprehension, keyboard use, VoiceOver, export time and a repeat export. Validate public indexability after launch. Track real query impressions and sample answer accuracy. Lighthouse cannot measure AI citation rates.

---

### Task 7 · Agent handoff and Cloudflare release

**Goal:** Give a fresh contributor one verified path from clone to release and rollback.

**Files:** `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, `docs/agents/release.md`, `docs/agents/development.md`, `docs/adr/0003-quality.md`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `renovate.json`, `package.json`

**Acceptance Criteria:**

- [ ] A fresh clone runs the sample without credentials. A second contributor can locate the renderer, change a scene and run the relevant checks using repository instructions.
- [ ] CI validates the built artifact, reports all requested checks and blocks promotion on failure. A separately authorized release passes a smoke test and records rollback evidence.

**Verify:** `bun run verify && bunx cf deploy --prebuilt --dry-run` → exit 0 and the evidence listed above.

**Steps:**

- [ ] Keep the short root files authoritative. Put details in linked guides. Give each guide a first command, expected output, relevant files, failure diagnosis and cleanup. Include a recipe for adding a scene without changing preview/export parity. Document all environment variable names and owners without values.
- [ ] Make `verify` compose `check`, `test:e2e`, `test:media` and `lighthouse`. CI installs pinned tool versions, browser binaries and FFmpeg. Store failed screenshots, media probes and Lighthouse reports using synthetic fixtures. Exclude personal files from artifacts. Run dependency updates through the same pipeline.
- [ ] Build in a clean checkout. Check that `git ls-files .reference` prints nothing. Confirm the deployment target, account, origin and narrowly scoped secrets for each environment. The CLI must resolve the local package.

```sh
bun install --frozen-lockfile
bunx cf --version
bun run verify
bunx cf deploy --prebuilt --dry-run
```

- [ ] For an authorized release use `bunx cf deploy --prebuilt` with the reviewed environment-specific output. Inspect the preview on mobile before promoting. Keep the previous verified artifact and version. Rehearse restoring the previous artifact on staging. Smoke-test HTML, headers, a known public query, export, indexing and immediate rollback after a failed smoke test. Document results in the release record.
- [ ] Close the release only after recording the domain, actual scores, phone test results, source visibility checks and limits. Decide the official name and production domain before publishing.
