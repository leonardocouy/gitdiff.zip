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

<a href="https://gitdiff.zip/example">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/recap-still.webp">
    <img src="docs/readme/recap.webp" width="1200" alt="Watch the fictional 2025 recap with 294 active days and a Side Quest Specialist year card.">
  </picture>
</a>

gitdiff.zip is an open-source app that turns a year of GitHub activity into a vertical video with music. Let AI pick the highlights, or narrow the topics before you copy the command. Watch up to 12 scenes, save a clip or download nine share cards.

[Create your recap](https://gitdiff.zip/) · [Watch with music](https://gitdiff.zip/example) · [Architecture](#architecture) · [Contribute](CONTRIBUTING.md)

<details>
<summary><strong>Make and share a recap in three steps</strong></summary>

**1. Choose your data.** [Pick a year](https://gitdiff.zip/). Use **Username** for your public calendar. For languages and reviews, run the **GitHub CLI** command and paste its output. You can also [try the example](https://gitdiff.zip/example) without signing in.

<img src="docs/readme/source.webp" width="560" alt="The creator offers GitHub CLI, Username and Watch example.">

**2. Find a highlight.** Create your video and open **Video transcript**. Select a scene to jump to it. In the example, **07 Languages** shows which languages appeared in 348 changes.

<img src="docs/readme/transcript.webp" width="560" alt="Scene 7 lists TypeScript first with 134 changes, followed by Python with 48.">

**3. Share a scene or the whole year.** Save the current scene or the full MP4. For still images, open **Share cards** and select **Download ZIP**.

<img src="docs/readme/cards.webp" width="560" alt="Share cards previews the cover, active days and closing card. The ZIP includes story, feed and link preview sizes.">

</details>

## Run locally

Use Node 26.14.0 and Bun 1.4.5. The [example](http://localhost:4321/example) and automated tests use fictional activity. They need no credentials.

```sh
bun install --frozen-lockfile
bun run dev
```

For live creation, start the server with `OPENROUTER_API_KEY` in its environment. Keep the secret outside the repository. This example assumes a private file that defines only that key.

```sh
bun --env-file="$HOME/.env.openrouter" run dev
```

Docker users can start the example with `docker compose up --build --wait`. See [development](docs/agents/development.md) for setup and worktree instructions.

## Make a video

1. Open [the creator](http://localhost:4321/) and choose a year. In January, the creator starts on the year that just ended. Select **Username** for a public calendar without the CLI.
2. For a signed-in export, open **Story focus** under the GitHub CLI command. All topics start selected. Keep any combination.
3. Copy the updated command. Run it in a terminal with GitHub CLI signed in. Paste the output or choose a JSON file.
4. Choose **Unzip my year**. The AI selects eligible highlights, a tone and a score. It gives the year card a nickname.
5. Tap the sides, use the arrow keys or jump from **Video transcript**. Open **Check the numbers** to inspect the evidence.
6. Choose **Save full MP4**, **Save scene** or **Scene PNG**. Open **Share cards** to download a ZIP with story, feed and wide PNGs.

If the years differ, choose the suggested year. For example, **Use 2025** checks the same import again locally.

**Change focus** keeps the validated import in memory. Narrow it without running the command again. If a new topic needs more data, run the updated command. **Change year** clears the import and download links.

The full set lasts 57.6 seconds. Fewer facts or topics produce a shorter cut. **Full Tilt** is the default soundtrack. The director can choose a different score for the reveal.

Each valid submission asks OpenRouter for one decision. Changing checkboxes, opening the example, playing scenes and saving files make no model requests.

The Worker sends numeric summaries and topic codes. Names, dated activity, change titles and file paths stay out of the model request. Public lookup sends the username and year to the Worker for GitHub. The app uses no database. See [the director contract](docs/agents/director.md) and [how visibility changes totals](docs/adr/0002-visibility.md).

### Compare two years

The creator compares January 1 through the same cutoff in both years. Public calendars can show contributions and active days. The CLI adds up to five languages, pull requests opened and merged, issues and review activity.

For a single image with both years, open **Check the numbers** and select **Comparison PNG**. This option appears when both years have comparable activity details.

With all topics selected, the short command uses GitHub search. It counts reviewed pull requests by opening date and checks up to 100 merged titles for `fix:` or `hotfix:`. A title cannot identify who caused a bug.

For a detailed scan, select all topics and expand **Save a file or run a full scan**. Download and inspect [gitdiff.mjs](http://localhost:4321/gitdiff.mjs). Run `bun gitdiff.mjs 2026` in the download directory with GitHub CLI signed in.

From the project root, these commands run the same scan in a new private directory.

```sh
project=$PWD
out=$(mktemp -d)
(cd "$out" && bun "$project/scripts/export-calendar.ts" 2026 --details)
printf '%s\n' "$out/calendar-2026-stories.json"
```

Choose the resulting file in **GitHub CLI**. The scan verifies authors, counts reviews by submission date and ranks file types across merged changes. See [GitHub CLI details](docs/agents/github.md) for limits and privacy.

Each 4.8-second scene has 144 frames at 1080 × 1920 with stereo AAC. The full film contains up to 1,728 frames. Saving requires a browser with H.264 WebCodecs support over HTTPS or localhost. [Phone checks](docs/agents/video.md#phone-release-checks) remain separate from automated browser tests.

## Verify a change

```sh
bun run check
bunx playwright install webkit
bun run verify
```

The full suite uses Chrome, WebKit, unzip, FFmpeg and FFprobe. On a compatible Mac, run `bun run test:media:webkit` after the main suite finishes. See [quality checks](docs/agents/quality.md).

## Architecture

Your browser reads CLI files and renders videos on your device. Both API routes run on a Cloudflare Worker. A public lookup sends your username and year to GitHub through the Worker.

```mermaid
flowchart TD
    accTitle: How gitdiff.zip creates a recap
    accDescr: The browser reads a local export or requests a public calendar. The Worker sends counts and topic codes to OpenRouter. The browser uses the returned choices to render files locally.
    github([GitHub]) -->|Public calendar| lookup["/api/calendar"]
    lookup --> browser[Browser]
    cli([GitHub CLI]) -->|Local JSON| browser
    browser -->|Summary| director["/api/direct"]
    director -->|Choices| browser
    director <--> ai([OpenRouter])
    browser -->|Export| files["MP4 · PNG · ZIP"]
    classDef local fill:#103C2B,stroke:#218649,color:#F1F8ED
    classDef api fill:#52EF89,stroke:#218649,color:#061710
    classDef external fill:#F1F8ED,stroke:#218649,color:#061710
    class cli,browser,files local
    class lookup,director api
    class github,ai external
```

The [director](src/server/director.ts) sends counts and topic codes to OpenRouter to select highlights and music. The example uses a [recorded choice](src/story/example.ts) and needs no API key. The [renderer](src/story/render.ts) draws the same frames for playback and [MP4 export](src/export/mp4.ts).

## Contribute

Try the [example](https://gitdiff.zip/example) with fictional data. If a scene is confusing, [suggest a change](https://github.com/leonardocouy/gitdiff.zip/issues/new/choose). To change the code, [run the example locally](CONTRIBUTING.md#run-the-example) and [open a pull request](CONTRIBUTING.md#send-a-pull-request). Coding agents can use [AGENTS.md](AGENTS.md).

Never attach a calendar export, token or private project details to a public issue. [Report security problems privately](SECURITY.md).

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
