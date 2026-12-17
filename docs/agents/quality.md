# Verify a release

Run `bun run verify` from a local checkout. Install Chrome, FFmpeg and FFprobe first. Run `bunx playwright install webkit` before browser tests. See the [development guide](development.md). Expect the static checks, unit tests, two browser engines, MP4 inspection and Lighthouse to finish with code zero.

## Entry points

| Work                                          | Command after building        | What to inspect                                                                    |
| --------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------- |
| Form, keyboard, local file and recovery       | `bun run test:e2e`            | Test failures include screenshots and traces under `test-results/`.                |
| Audio duration, loudness, peaks and mono gaps | `bun run test:audio`          | Inspect all six stereo scores.                                                     |
| Chrome encoder and file sharing               | `bun run test:media`          | Decode six MP4s and a custom mix. Compare PCM hashes. Native sharing is simulated. |
| WebKit encoder on a compatible Mac            | `bun run test:media:webkit`   | Check the same video contract, including full-range 4:2:0.                         |
| Performance and discovery                     | `bun run lighthouse`          | Open `.lighthouse/results.json` and the corresponding HTML reports.                |
| One audit per page and device                 | `bun run lighthouse --sample` | Use during development. Run the full suite before release.                         |
| Poster or social image                        | `bun run artwork`             | Review six covers, six thumbnails and the social card. Rebuild to include them.    |
| Bundled libraries and fonts                   | `bun run licenses`            | Review `public/licenses.txt` and changes to the sources.                           |

The test runner starts a fresh Astro preview on an available loopback port. It stops that process on completion. Use synthetic calendars. Keep private files out of traces, screenshots and CI artifacts.

## What the gate checks

Keep the initial home page under 30 KiB of compressed JavaScript. It must not request audio, video, the renderer, the encoder or analytics before an action. Accessibility checks cover 320–1440 CSS pixels, enlarged text, keyboard controls, reduced motion and error states.

Lighthouse measures the four public routes three times per device. The performance median must be at least 95. Accessibility, best practices, SEO and agentic browsing must each reach 100 on every run. Each run must keep largest contentful paint at or below 2.5 seconds and layout shift at or below 0.1. A missing category fails the gate. Inspect every miss, even when the median passes. Avoid running other browser workloads during the audit.

Use the local release build for the audit. Staging intentionally has `noindex`. Check its headers and canonical origin separately. If a route redirects, compare `build.format`, the sitemap and Cloudflare's HTML handling.

## What remains manual

Read the pages without scripts. Compare their visible answers with `llms.txt` and the structured data. Check search impressions and answer accuracy after a production launch. Scores do not predict citations. See [Google's AI search guidance](https://developers.google.com/search/docs/appearance/ai-features).

Verify the [physical phone checklist](video.md) separately. When field data exists, examine the 75th percentile of interaction to next paint against 200 ms. A local audit cannot supply real-user measurements.
