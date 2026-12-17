# Working on RetroGH

Make a 15-second story from a validated calendar. Someone unfamiliar with GitHub should understand it with the sound off.

## Start here

1. Read [README.md](README.md) for setup and [CONTEXT.md](CONTEXT.md) for the numbers.
2. Check `git status --short`. Preserve unrelated files. Use English and strict TypeScript.
3. Run `bun install --frozen-lockfile` on a fresh checkout. Start `bun run dev` and open `/example`. No secrets are needed.
4. Read the guide for your task. Reproduce the issue with a synthetic example before editing.

| Task                              | Start in                                    | Guide                                     |
| --------------------------------- | ------------------------------------------- | ----------------------------------------- |
| Toolchain, local server, Docker   | `package.json`, `astro.config.ts`           | [Development](docs/agents/development.md) |
| Lookup, import or calendar counts | `src/calendar/`, `src/server/github.ts`     | [GitHub](docs/agents/github.md)           |
| Story, soundtrack, MP4            | `src/story/render.ts`, `src/export/mp4.ts`  | [Video](docs/agents/video.md)             |
| Form, player or visual direction  | `src/ui/`, `src/styles/`                    | [Design](DESIGN.md)                       |
| Metadata, access and speed        | `src/layouts/`, `src/pages/`                | [Quality](docs/agents/quality.md)         |
| Public events                     | `src/analytics/`, `src/server/posthog.ts`   | [PostHog](docs/agents/analytics.md)       |
| Staging, production or recovery   | `cloudflare.config.ts`, `scripts/deploy.ts` | [Release](docs/agents/release.md)         |

## Constraints

- Keep one Bun package and the checked-in lockfile. Use `bunx cf` for Cloudflare.
- Keep public answers in HTML. Load the renderer on demand and the encoder on save.
- Use one drawing function for a given frame in preview and export. Keep motion deterministic.
- Preserve the approved Skyline option. Update the transcript, thumbnails and tests with a new style.
- Keep imported dates and completed videos on the device. Never put identity or calendar data into a URL or event.
- Exclude real calendars, recordings, tokens and local environments from Git, Docker, logs and CI artifacts.
- Use `src/config/site.ts` for the working brand. Until a name and domain are confirmed, use staging.
- Publish only when authorized. Check the target, inspect the dry run and record the previous version.

## Verify

Use `bun run format`, then `bun run check`. Run relevant browser or media tests after building. Run `bun run verify` before release. Include what you tested, what failed and any remaining manual checks. Stage explicit paths only. Keep commits free of attribution footers.

<!-- posthog:setup:start -->

The local Hog CLI targets project 294719. Check `hog --no-telemetry setup status` first. Read the [event contract](docs/agents/analytics.md) before changing instrumentation.

<!-- posthog:setup:end -->
