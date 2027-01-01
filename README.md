<h1 align="center">
  <a href="https://gitdiff.zip/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/logos/gitdiff-on-dark.svg">
      <img src="public/logos/gitdiff-ink.svg" width="230" alt="gitdiff.zip">
    </picture>
  </a>
</h1>
<p align="center">
  <a href="https://github.com/leonardocouy/gitdiff.zip/actions/workflows/ci.yml"><img src="https://github.com/leonardocouy/gitdiff.zip/actions/workflows/ci.yml/badge.svg?branch=main" alt="Build and test status on main"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/leonardocouy/gitdiff.zip?color=218649" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://gitdiff.zip/example">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/recap-still.webp">
      <img src="docs/readme/recap.webp" width="1200" alt="Watch the fictional 2025 recap with 294 active days and a Side Quest Specialist year card.">
    </picture>
  </a>
</p>

Turn a year on GitHub into a vertical video with music. Enter your username or import GitHub CLI data. Compare cuts, publish a link or download the video, a scene or 9 images.

[Create your recap](https://gitdiff.zip/) · [Watch with music](https://gitdiff.zip/example) · [Architecture](#architecture) · [Contribute](CONTRIBUTING.md)

<details>
<summary><strong>Explore the example in three steps</strong></summary>

**1. Start with a fictional year.** Select [Watch example](https://gitdiff.zip/example) next to **GitHub CLI** and **Username**. You can try every export without signing in.

<img src="docs/readme/source.webp" width="560" alt="The creator offers GitHub CLI, Username and Watch example.">

**2. Which language took off?** Open **Video transcript** and select **07 Languages**. TypeScript leads with 134 changes. Jump to **10 Breakout** to see how Python grew from 4 changes to 48.

<img src="docs/readme/transcript.webp" width="560" alt="Scene 7 lists TypeScript first with 134 changes, followed by Python with 48.">

**3. Save a favorite.** Choose **Export scene** for a single scene or **Export full MP4** for all 12. For still images, open **Share cards** and select **Download ZIP**.

<img src="docs/readme/cards.webp" width="560" alt="A preview shows the cover, active days and closing card. The ZIP includes story, feed and link preview sizes.">

</details>

## Make a video

1. [Choose a year](https://gitdiff.zip/). In January, the app starts with the year that just ended.
2. Select **Username** for a public calendar. For languages, pull requests and reviews, use **GitHub CLI** and follow the steps below.
3. Select **Create my video**. AI picks the highlights and music, sets the tone and names your year card.
4. Tap either side of the video or use the arrow keys. Jump to a scene from **Video transcript**. Open **Check the numbers** to see how each count works.
5. Select **Try another cut** for a different track and a new reveal when possible. Compare drafts in this tab. **Refresh activity** fetches a new public calendar.
6. Choose **Share video** and **Publish link** to share your chosen cut. Clear the optional username for an anonymous link.
7. Select **Export full MP4** or **Export scene**, then download or share the file. For images, save a scene as a PNG or open **Share cards** and select **Download ZIP**.

Each scene lasts 4.8 seconds. The longest video runs for 57.6 seconds across 12 scenes. **Full Tilt** is the default track. AI can select another track to match your highlights.

### Keep one link

A link such as `gitdiff.zip/octocat-X3a29Lm82pQ4` opens the last cut you published. Anyone with the link can watch and download it. To open on a highlight, select a scene and check **Start at scene** in **Share link**.

<img src="docs/readme/shared.png" width="560" alt="Link preview for a fictional Side Quest Specialist with 7,947 contributions across 294 active days in 2025.">

Your browser remembers the link under **My published videos**. Open **Manage link** and save the private edit link somewhere safe. It grants permission to replace or remove the video on another device. We can’t recover a lost key. Usernames are unverified.

Try a different cut or use **Manage link → Use new activity**. Nothing changes publicly until you choose **Update link → Replace published video**. To take the video down, use **Manage link → Unpublish → Remove link**.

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

Creating a video or requesting a new cut sends topic codes and counts through the Cloudflare Worker to OpenRouter. Another cut includes the previous track code. The model receives no names, dates, titles or file paths. Changing topics, watching the example and exporting files make no AI requests.

For a public calendar, the Worker sends the username and year to GitHub. For an import, your browser reads the JSON locally. Only **Publish link** or **Replace published video** saves the selected scenes, activity heatmap and soundtrack code in Cloudflare D1. The original JSON and exported files stay on your device. See [privacy](https://gitdiff.zip/privacy), [how AI chooses highlights](docs/agents/director.md) and [why totals can differ](docs/adr/0002-visibility.md).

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

## Architecture

Your browser reads CLI files and renders videos on your device. A Cloudflare Worker handles calendar lookups, AI choices, anonymous events and publishing. For a public calendar, the Worker sends your username and year to GitHub.

<p align="center">
  <img src="docs/readme/architecture.svg" width="570" alt="The browser gets a public calendar through /api/calendar or reads a CLI export locally. It exchanges a summary for story choices through /api/direct and exports MP4, PNG or ZIP files locally.">
</p>

The [director](src/server/director.ts) sends counts and topic codes to OpenRouter. The model chooses highlights and music. The example uses a [recorded choice](src/story/example.ts) and needs no API key. The [renderer](src/story/render.ts) draws the same frames for playback and [MP4 export](src/export/mp4.ts).

The [sharing guide](docs/agents/sharing.md) covers edit keys, D1 migrations, public playback and link previews. Local development uses a local D1 database.

## Contribute

Try the [example](https://gitdiff.zip/example) with fictional data. If a scene is confusing, [suggest a change](https://github.com/leonardocouy/gitdiff.zip/issues/new/choose). To change the code, [run the example locally](CONTRIBUTING.md#run-the-example) and [open a pull request](CONTRIBUTING.md#send-a-pull-request). Coding agents can use [AGENTS.md](AGENTS.md).

Never attach a calendar export, token or private project details to a public issue. [Report security problems privately](SECURITY.md).

If you enjoyed your recap, you can [buy me a beer](https://buymeacoffee.com/leonardoflores).

## Project map

- [Agent instructions](AGENTS.md) · [Terms](CONTEXT.md) · [Visual direction](DESIGN.md)
- [Calendars](docs/agents/github.md) · [AI decisions](docs/agents/director.md) · [Video and audio](docs/agents/video.md) · [Analytics](docs/agents/analytics.md)
- [Model research](docs/research/2026-12-17-story-bench/README.md) · [Visual references](docs/research/2026-12-17-language-shapes.md)
- [Cloudflare release and rollback](docs/agents/release.md) · [Architecture decisions](docs/adr/) · [Third-party notices](public/licenses.txt)

The Bun package and production Worker keep the name `github-wrapped`. This project is independent of GitHub.

## Contributors

[@leonardocouy](https://github.com/leonardocouy) created gitdiff.zip. [Meet everyone who contributed](https://github.com/leonardocouy/gitdiff.zip/graphs/contributors).

## License

The application source code uses the [MIT license](LICENSE). See [credits and separate terms](public/licenses.txt) for third-party code, fonts and sound effects.
