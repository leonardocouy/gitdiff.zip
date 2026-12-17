# Development

Run `bun install --frozen-lockfile` and `bun run dev`. Use `bun run astro dev status` if Astro started in the background. Run `bun run astro dev stop` only for a server you started.

Run `docker compose up --build --wait` for a separate Linux environment. The image installs its own dependencies. Only src and public mount from the host. If port 4321 is busy, prefix Compose with `PORT=4325`. Use the same port for the browser. Run `docker compose down` when finished.

Check the home page with `curl -fsS http://localhost:4321/`. A successful response includes the site title. For startup failures check `docker compose logs site` and the Node and Bun pins. Rebuild after dependency or configuration changes.

A local checkout needs no .env file. Copy .env.example only to change the origin. Keep each worktree's local files out of version control.
