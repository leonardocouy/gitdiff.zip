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

PostHog setup is in progress for this folder. Run `hog setup` to go on with it. Don't install PostHog any other way.
<!-- posthog:setup:end -->
