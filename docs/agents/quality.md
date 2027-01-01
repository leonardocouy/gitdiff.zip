# Verify a release

Run `bun run verify` from a local checkout. Install Chrome, unzip, FFmpeg and FFprobe first. Run `bunx playwright install webkit` before browser tests. See the [development guide](development.md). Expect the static checks, unit tests, two browser engines, MP4 inspection and Lighthouse to finish with code zero.

## Entry points

| Work                                          | Command after building        | What to inspect                                                                                                                                |
| --------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Form, keyboard, local file and recovery       | `bun run test:e2e`            | Test failures include screenshots and traces under `test-results/`.                                                                            |
| Audio duration, loudness, peaks and mono gaps | `bun run test:audio`          | Inspect all eight stereo scores.                                                                                                               |
| Chrome encoder and file sharing               | `bun run test:media`          | Check eight scores, full films, isolated clips and a single active date. Compare audio hashes and preview pixels. Native sharing is simulated. |
| WebKit encoder on a compatible Mac            | `bun run test:media:webkit`   | Check the same video contract, including full-range 4:2:0.                                                                                     |
| Performance and discovery                     | `bun run lighthouse`          | Open `.lighthouse/results.json` and the corresponding HTML reports.                                                                            |
| One audit per page and device                 | `bun run lighthouse --sample` | Use during development. Run the full suite before release.                                                                                     |
| Example poster                                | `bun run artwork`             | Review the example cover and rebuild. The kit supplies the separate social card.                                                               |
| Bundled libraries and fonts                   | `bun run licenses`            | Review `public/licenses.txt` and changes to the sources.                                                                                       |

Run `bun run test:worker` for D1 access and social preview checks. It also runs at the start of `bun run test:e2e`. Use only generated keys and fictional data.

Run browser suites sequentially. They share a Playwright output directory. The director fixture intercepts live creation requests.

The test runner starts a fresh Astro preview on an available loopback port. It stops that process on completion. Use synthetic calendars. Keep private files out of traces, screenshots and CI artifacts.

## What the gate checks

Keep the initial home page under 30 KiB of compressed JavaScript. It must not request audio, video, the renderer, the encoder or analytics before an action. Accessibility checks cover 320–1440 CSS pixels, enlarged text, keyboard controls, reduced motion and error states. Verify scene images, all nine ZIP entries and the two-year comparison PNG with H.264 disabled. Compare the [standalone download](github.md) with a local bundle.

Lighthouse measures the four public routes three times per device. The performance median must be at least 95. Accessibility, best practices, SEO and agentic browsing must each reach 100 on every run. Each run must keep largest contentful paint at or below 2.5 seconds and layout shift at or below 0.1. A missing category fails the gate. Inspect every miss, even when the median passes. Avoid running other browser workloads during the audit.

Use the local release build for the audit. Staging intentionally has `noindex`. Check its headers and canonical origin separately. If a route redirects, compare `build.format`, the sitemap and Cloudflare's HTML handling.

## Check a topic change

Run `bun test tests/unit/focus.test.ts` to check all 63 nonempty combinations. Then run the two browser projects with `tests/e2e/focus.spec.ts`. Include a limited file, a complete import, a rejected choice and an empty topic. A focused command must omit the unchecked queries. No private input may enter logs or analytics.

## What remains manual

Read the pages without scripts. Compare their visible answers with `llms.txt` and the structured data. Check search impressions and answer accuracy after a production launch. Scores do not predict citations. See [Google's AI search guidance](https://developers.google.com/search/docs/appearance/ai-features).

Verify the [physical phone checklist](video.md) separately. When field data exists, examine the 75th percentile of interaction to next paint against 200 ms. A local audit cannot supply real-user measurements.

See the [gitdiff.zip results](../releases/2026-12-18-gitdiff.md) for focus, scanner, media and performance checks. The [first 12-scene build](../releases/2026-12-18-local.md) records earlier results.
