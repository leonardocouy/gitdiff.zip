# Develop locally

```sh
bun install --frozen-lockfile
bun run dev
```

The dev server and the build use Bun to bundle the [optional GitHub scanner](github.md). Restart the dev server after changing its source.

Use the Node and Bun versions in `.node-version` and `.bun-version`. Bun installs and runs project commands. Node runs Astro. Verify the home page with `curl -fsS http://localhost:4321/`. It should include the title and the example link.

Open [the example](http://localhost:4321/example) to work without a network dependency on GitHub. A public lookup needs access to GitHub. Personal import uses GitHub CLI on the owner's machine. Local analytics stay off.

For live creation, supply `OPENROUTER_API_KEY` only to the server. For example, run `bun --env-file="$HOME/.env.openrouter" run dev` with an existing private file. Restart the development server after changing bindings. Never inspect credential values, copy them into the checkout or prefix the key with `PUBLIC_`. The example and tests require no key. Read [the director contract](director.md).

## Daily workflow

- Use `bun test tests/unit/story.test.ts` for story logic. Add fixtures in `tests/fixtures/`.
- Run `bun run format` and `bun run check`. Expect formatting, lint, Worker types, Astro diagnostics, Bun tests and a production build.
- Build before preview checks. `bun run test:e2e` uses Chrome and WebKit. The [quality guide](quality.md) covers installation and media tools.
- Use Ctrl+C to stop a foreground dev server. For background mode, use `bun run dev --background`, `bun run astro dev status` and `bun run astro dev stop`. Stop only your server.
- The dev and preview commands apply local D1 migrations. Each automated preview creates and removes its own temporary database and rate limits. Run browser suites sequentially because they share a results directory.

## Docker

```sh
docker compose up --build --wait
curl -fsS http://127.0.0.1:4321/example -o /dev/null
docker compose down
```

The container installs Linux dependencies and mounts `src` and `public` read-only. Rebuild after changing configuration or dependencies. Set `PORT=4325` for another host port. If health checks fail, read `docker compose logs site`. Check the toolchain pins and port availability.

## Configuration

No environment file is required for development with the example. Copy `.env.example` only to customize local defaults. In a worktree, inspect local environment filenames and copy required untracked settings from the source checkout. Keep them ignored. Do not transfer production secrets into local builds.

Use `bun outdated` and inspect peer dependencies before upgrading. Pin direct dependencies and commit `bun.lock`. Update CI and Docker when a runtime changes. Regenerate credits with `bun run licenses`. Check `bun pm view @astrojs/check@latest peerDependencies` before moving beyond TypeScript 6. The checker currently accepts 5 and 6.

`src/config/site.ts` owns the name and metadata. After a rename, regenerate artwork and credits, update the guides and check the social card. Treat the Worker, repository and analytics project as separate operational names.
