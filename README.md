<h1>
  <a href="https://gitdiff.zip/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/logos/gitdiff-on-dark.svg">
      <img src="public/logos/gitdiff-ink.svg" width="230" alt="gitdiff.zip">
    </picture>
  </a>
</h1>

Turn a year on GitHub into a vertical video with music. Enter your username or import GitHub CLI data. Share the full video, a scene or a set of 9 images.

[Create your recap](https://gitdiff.zip/) · [Watch the example](https://gitdiff.zip/example) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

## Make a video

1. [Choose a year](https://gitdiff.zip/). In January, the app starts with the year that just ended.
2. Select **Username** for a public calendar. For languages, pull requests and reviews, use **GitHub CLI** and follow the steps below.
3. Select **Create my video**. AI picks the highlights and music, sets the tone and names your year card.
4. Tap either side of the video or use the arrow keys. Jump to a scene from **Video transcript**. Open **Check the numbers** to see how each count works.
5. Select **Export full MP4** or **Export scene**, then download or share the file. For images, save a scene as a PNG or open **Share cards** and select **Download ZIP**.

Each scene lasts 4.8 seconds. The longest video runs for 57.6 seconds across 12 scenes. **Full Tilt** is the default track. AI can select another track to match your highlights.

### Use GitHub CLI

Sign in with `gh auth login`. Open **Choose topics** before copying the command. We include all topics by default.

Run the command in your terminal. Paste its output or open saved JSON with **Choose file**. If the year differs, select the suggested year to check the same import again.

**Change topics** keeps your import in this tab. Run a new command only if a topic needs more data. **Change year** clears the import and download links.

### Compare years

We compare matching dates starting on January 1. Open **Check the numbers** and select **Save comparison PNG** when both years have data.

The short command groups commits by project language. It counts the pull requests you reviewed by opening date and checks up to 100 merged titles for fix markers. A title can’t prove how many bugs someone fixed.

For a full scan, select all topics and open **File and scan options**. Download and review [gitdiff.mjs](https://gitdiff.zip/gitdiff.mjs). In the download folder, run `bun gitdiff.mjs 2026` with your year. Open `calendar-2026-stories.json` using **Choose file**.

The scan checks authors, counts reviews by submission date and ranks languages by the files changed. See [GitHub CLI limits](docs/agents/github.md).

### What leaves your device?

Each valid submission sends topic codes and counts through the Cloudflare Worker to OpenRouter. The model receives no names, dates, titles or file paths. Changing topics, watching the example and exporting files make no AI requests.

For a public calendar, the Worker sends the username and year to GitHub. For an import, your browser reads the JSON locally. The app uses no database. See [privacy](https://gitdiff.zip/privacy), [how AI chooses highlights](docs/agents/director.md) and [why totals can differ](docs/adr/0002-visibility.md).

## Run locally

Use Node 26.14.0 and Bun 1.4.5. The [example](http://localhost:4321/example) and tests use fictional activity and need no credentials.

```sh
bun install --frozen-lockfile
bun run dev
```

To create videos, start the server with `OPENROUTER_API_KEY`. Keep it outside the repository. This command assumes a private file containing only that key.

```sh
bun --env-file="$HOME/.env.openrouter" run dev
```

For Docker, run `docker compose up --build --wait`. See [development](docs/agents/development.md) for setup and worktrees.

To run a full scan from the project root, sign in to GitHub CLI and use a private directory.

```sh
project=$PWD
out=$(mktemp -d)
(cd "$out" && bun "$project/scripts/export-calendar.ts" 2026 --details)
printf '%s\n' "$out/calendar-2026-stories.json"
```

MP4 export needs HTTPS or localhost and H.264 encoding through WebCodecs. The video uses 1080 × 1920 pixels, 30 frames per second and stereo AAC. Each scene has 144 frames, up to 1,728 in total. See [phone checks](docs/agents/video.md#phone-release-checks).

## Verify a change

```sh
bun run check
bunx playwright install webkit
bun run verify
```

The full suite uses Chrome, WebKit, unzip, FFmpeg and FFprobe. On a compatible Mac, run `bun run test:media:webkit` after the main suite finishes. See [quality checks](docs/agents/quality.md).

## Contribute

Try the [example](https://gitdiff.zip/example) with fictional data. If a scene is confusing, [suggest a change](https://github.com/leonardocouy/gitdiff.zip/issues/new/choose). For a code change, start with the [contribution guide](CONTRIBUTING.md). Coding agents can use [AGENTS.md](AGENTS.md).

Never attach a calendar export, token or private project details to a public issue. [Report security problems privately](SECURITY.md).

## Project map

- [Agent instructions](AGENTS.md) · [Terms](CONTEXT.md) · [Visual direction](DESIGN.md)
- [Calendars](docs/agents/github.md) · [AI decisions](docs/agents/director.md) · [Video and audio](docs/agents/video.md) · [Analytics](docs/agents/analytics.md)
- [Model research](docs/research/2026-12-17-story-bench/README.md) · [Visual references](docs/research/2026-12-17-language-shapes.md)
- [Cloudflare release and rollback](docs/agents/release.md) · [Architecture decisions](docs/adr/) · [Third-party notices](public/licenses.txt)

The Bun package and production Worker keep the name `github-wrapped`. This project is independent of GitHub.

## License

The application source code uses the [MIT license](LICENSE). See [credits and separate terms](public/licenses.txt) for third-party code, fonts and sound effects.
