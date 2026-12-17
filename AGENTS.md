# Working on RetroGH

Start with [README.md](README.md). Read [CONTEXT.md](CONTEXT.md) for the meaning of each number. Use [DESIGN.md](DESIGN.md) for visual decisions.

- Use English, strict TypeScript, Bun and the committed bun.lock. Keep modules in their feature folder.
- Run `bun install --frozen-lockfile` on a fresh checkout. Use `bun run dev` for local work.
- Run `bun run check` before review. Use `bun run format` to fix formatting.
- Test observable behavior with synthetic calendars. Keep personal files, exports and credentials out of Git.
- Serve public copy as static HTML. Load the renderer and encoder on demand.
- Keep the entire date series on the device after lookup. Imported data stays local.
- Use `bunx cf` for Cloudflare. Only deploy when requested. Confirm the target and inspect the dry run first.
- Stage specific paths only. Preserve unrelated edits and omit attribution footers.

<!-- posthog:setup:start -->

## PostHog

This folder sends data to PostHog project 294719 on https://us.posthog.com, set in `posthog.json`. Start PostHog tasks with these commands:

- Adding tracking for a new feature: `hog skills read instrument-product-analytics`
- Feature flags and experiments: `hog skills read instrument-feature-flags`, `hog skills read instrument-experiments`
- Debugging errors (error tracking): `hog skills read instrument-error-tracking`
- Logs, metrics, and tracing (APM): `hog skills read instrument-logs`, `hog skills search metrics`, `hog skills read instrument-tracing`
- Querying data from other tools (data warehouse): `hog skills read instrument-data-warehouse`
- Tracking how agents use an MCP server (MCP analytics): `hog skills read instrument-mcp-analytics`
- Checking metrics or answering product questions: `hog query run "<HogQL>"` (see `hog skills search query data` for how to write HogQL)
- Sending PostHog's browser requests through the app's own domain (reverse proxy): `hog skills read instrument-reverse-proxy`
- Anything else: `hog skills search <keywords>`

<!-- posthog:setup:end -->
