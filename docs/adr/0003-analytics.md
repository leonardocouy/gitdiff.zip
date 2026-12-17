# 3. Measure the public creator with a small event contract

We want to see where visitors encounter problems. We do not need identities, usernames, calendar dates, contribution totals, files, URLs, cookies or recordings.

Listen for explicit actions in the public creator and example link. The browser generates one random ID per page load. It sends the event name, action time and ID to a same-origin Worker. A staging export arrived 29 milliseconds after the subsequent download click. Use the browser's timestamp when the request arrives within one minute of that time. Reject stale or invalid events. The service's clock correction moved a download 25 ms ahead of its completed export in a later staging test. Set [disable_skew_correction](https://posthog.com/docs/api/capture-v1#event-options) to keep the validated browser time. It skips requests for local builds, other origins, Do Not Track and Global Privacy Control. Imported calendars and example exports emit no events.

The Worker enforces a strict allowlist, checks the request origin and applies a per-location rate limit. The server sets the environment from the build. It uses [PostHog's Worker SDK pattern](https://posthog.com/docs/libraries/cloudflare-workers) with immediate delivery inside `waitUntil`. GeoIP and person processing are disabled. The project disables autocapture and session recording and anonymizes IPs. The SDK and project token stay outside the browser bundle.

The [dashboard](https://us.posthog.com/project/294719/dashboard/2522875) filters for production. Its funnel counts visits, not unique people across devices. A download request is a click. A completed share means the native share promise resolved. Neither confirms publication.

## Evidence from maintained Astro projects

On December 17, 2026 we searched GitHub with `gh search repos 'astro posthog pushed:>=2026-01-01' --stars '>=10'`, `gh search code '"astro" "posthog-js" filename:package.json'` and `gh search code '"posthog.init" extension:astro'`. We inspected local clones, package manifests, documentation, licenses and the integration files. We required more than one non-merge commit in 2026. Counts are lower bounds from the local history. Branch activity alone did not qualify a result.

| Reference                                                                                                                       | 2026 commits seen | License     | Decision                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------: | ----------- | ------------------------------------------------------------------------- |
| [CocoIndex](https://github.com/cocoindex-io/cocoindex/blob/e55a410/docs/src/components/Analytics.astro)                         |                45 | Apache-2.0  | Gate by origin and build. Keep analytics out of the initial download.     |
| [Papra](https://github.com/papra-hq/papra/blob/1dec724/apps/website/src/components/PosthogAnalytics.astro)                      |                54 | AGPL-3.0    | Skip unconfigured environments and avoid anonymous profiles.              |
| [OpenAPI.tools](https://github.com/apisyouwonthate/openapi.tools/blob/9b496f6/src/components/PostHog.astro)                     |                51 | MIT         | Separate environment configuration from presentation.                     |
| [B2B SaaS Kit](https://github.com/fogbender/b2b-saaskit/blob/148385d/src/components/head/posthog.ts)                            |                 6 | MIT         | Keep local development independent of a project key.                      |
| [Awesome Prometheus Alerts](https://github.com/samber/awesome-prometheus-alerts/blob/52bae5e/site/src/components/posthog.astro) |                45 | MIT         | Turn off recording.                                                       |
| [Zero to Nix](https://github.com/DeterminateSystems/zero-to-nix/blob/d64df86/src/components/Posthog.astro)                      |               101 | CC BY-NC-SA | We have one site, so cross-domain identifiers would add unnecessary data. |

These projects informed the decisions. All application code here is original. See [PostHog for Astro](https://posthog.com/docs/libraries/astro) and the [capture API](https://posthog.com/docs/api/capture).
