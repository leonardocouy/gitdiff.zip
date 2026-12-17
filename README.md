# RetroGH

Create a 15-second video from a GitHub contribution calendar.

## Local development

Use Node 26.14.0 and Bun 1.4.5. The example works without credentials.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost](http://localhost:4321). For Docker, run `docker compose up --build --wait`. Run `bun run check` for formatting, lint, types, unit tests and build.

[Development](docs/agents/development.md) · [Agent instructions](AGENTS.md) · [Design](DESIGN.md)
