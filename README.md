# RetroGH

Turn a GitHub contribution calendar into a 15-second vertical video. Use a public profile or import your own dates. Preview the result with music and save an MP4.

**RetroGH** is the working name. The repository is `github-wrapped`. [Try the example](https://github-wrapped-preview.leofcouy.workers.dev/example) using invented activity.

## Run locally

Use Node 26.14.0 and Bun 1.4.5. The example needs no credentials.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [the example](http://localhost:4321/example). Press **Play with music**. Pick a style, change **Soundtrack**, then choose **Save MP4**. Select **Download MP4** when the file is ready.

| Skyline                                          | Orbit                                          | Arcade                                            | Vinyl                                             | Bloom                                      | Rally                                        |
| ------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------- | ------------------------------------------------- | ------------------------------------------ | -------------------------------------------- |
| ![Green city](public/posters/skyline-thumb.webp) | ![Star globe](public/posters/orbit-thumb.webp) | ![Pixel trophy](public/posters/arcade-thumb.webp) | ![Record player](public/posters/vinyl-thumb.webp) | ![Garden](public/posters/bloom-thumb.webp) | ![Race car](public/posters/rally-thumb.webp) |
| Green Lights                                     | Night Flight                                   | New High                                          | Side A                                            | First Light                                | Full Tilt                                    |

A style picks its matching track. You can choose any of the six scores or the original effects. **Make my video** carries that choice to the creator. For example, [Bloom with Full Tilt](http://localhost:4321/example#bloom/rally) uses a garden and a drum and bass score.

Docker also works. Start with `docker compose up --build --wait`. Stop that stack with `docker compose down`. See [development](docs/agents/development.md).

## Make your own video

1. Open [the creator](http://localhost:4321/). Enter a GitHub username and choose the year.
2. Choose **Make my video**. Check the date range and transcript. Each active day counts once.
3. Pick the animation and soundtrack. Save the MP4. **Share** opens the system sheet on supported devices.

For a signed-in calendar, use `gh auth status` and `bun run calendar 2025`. Select **Import my calendar**, choose 2025 and open `calendar-2025.json`. [Why totals can differ](docs/adr/0002-visibility.md).

Astro serves static HTML. A Cloudflare Worker reads signed-out calendars and accepts a small set of anonymous public events. Imported calendars stay in the browser. No database or rendering service is required.

The browser draws all 450 frames and writes a 1080 × 1920 H.264 file with stereo AAC. Export requires WebCodecs with an H.264 encoder over HTTPS or localhost. [Phone verification](docs/agents/video.md#phone-release-checks) remains separate from desktop browser tests.

## Verify a change

```sh
bun run check
bunx playwright install webkit
bun run verify
```

The full suite also needs Chrome, FFmpeg and FFprobe. On a compatible Mac run `bun run test:media:webkit`. Review [quality checks](docs/agents/quality.md) before reporting scores.

## Project map

- [Agent entry point](AGENTS.md) · [Terms](CONTEXT.md) · [Visual direction](DESIGN.md)
- [Calendars](docs/agents/github.md) · [Animation and audio](docs/agents/video.md) · [Analytics](docs/agents/analytics.md)
- [Staging test results](docs/releases/2026-12-17.md)
- [Cloudflare release and rollback](docs/agents/release.md) · [Architecture decisions](docs/adr/) · [Third-party notices](public/licenses.txt)

This is an independent project. GitHub does not sponsor it.
