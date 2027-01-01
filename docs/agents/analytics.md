# Verify anonymous analytics

Run `hog --no-telemetry setup status`. Expect a connected CLI linked by `posthog.json` to the existing project. Use `hog --no-telemetry setup` only when the local checkout is unlinked. Confirm project 294719 in the US region. Never print a project response containing keys.

The staging smoke test prints UTC action times in event order. Match each timestamp to the stored event to the millisecond. Keep the one-minute check in the Worker. It bounds the client time before the SDK disables [PostHog clock correction](https://posthog.com/docs/api/capture-v1#event-options).

Matching browser files cannot confirm a Worker update. If timestamps differ during rollout, check traffic and repeat the export after propagation. Record both results in the release report.

The gitdiff.zip name does not change the linked PostHog project. Checkbox selections, imported stories, link management and shared video pages generate no analytics events. Never send edit keys, slugs, titles or link destinations to PostHog.

## Event contract

The browser sends `event`, `at` and `visit` to `POST /api/event`. A visit is one random UUID per page load. The timestamp preserves action order across concurrent requests. The Worker accepts times within one minute of its clock and sets the environment.

- `src/analytics/events.ts` defines the event names and validation. Start there for any new event.
- `src/analytics/track.ts` checks origin, deployment and privacy preferences. Development, local imports and example playback are excluded. The creator link records `example_opened` on deployed origins.
- `src/pages/api/event.ts` validates requests and rate limits delivery. `src/server/posthog.ts` sends immediately inside Worker background work. Delivery failure must leave creation and download usable.
- Keep autocapture and recording off, IP anonymization on and person profiles disabled. Keep the SDK and the ingestion token on the Worker.

Run `bun test tests/unit/analytics.test.ts`, then `bun run check` and `bun run test:e2e`. Reject unexpected fields. Keep identity, date series, totals, filenames, URLs and errors out of event data.

## Staging check

After [the release smoke test](release.md), expect `recap_started`, `recap_ready`, `export_started`, `export_completed` and `download_requested` in time order. A 202 response acknowledges receipt by the Worker. Allow for ingestion delay and verify separately.

```sh
hog --no-telemetry query run "SELECT arraySort(groupArray((timestamp, event))) AS actions, countIf(properties.username IS NOT NULL OR properties.\$ip IS NOT NULL OR properties.\$current_url IS NOT NULL) AS unexpected FROM events WHERE timestamp > now() - INTERVAL 30 MINUTE AND properties.environment = 'staging' GROUP BY distinct_id HAVING countIf(event = 'export_started') > 0 LIMIT 5" | jq '.rows'
```

Expect zero unexpected fields. A download event means a click. A resolved share sheet cannot prove publication. If events are missing, check the browser clock, Do Not Track, Global Privacy Control, origin and Worker secret. Keep diagnostics aggregate.

The [production dashboard](https://us.posthog.com/project/294719/dashboard/2522875) excludes staging. The [decision record](../adr/0003-analytics.md) explains the research and privacy choices.
