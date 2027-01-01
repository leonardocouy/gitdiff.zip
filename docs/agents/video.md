# Change the video

Run `bun run build` and `bun run test:media` with Chrome, FFmpeg and FFprobe installed. Expect playable synthetic MP4s under `test-results/`. Keep real calendars and exports outside tests.

## Follow a frame

| Starting point                                | Responsibility                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `src/calendar/summarize.ts` and `weekends.ts` | Count dates, runs and complete weekends.                                                   |
| `src/story/brand.ts` and `theme.ts`           | Share the kit palette, wordmark, decorative ridge and signature between motion and stills. |
| `src/story/focus.ts`                          | Restrict the available facts to the checked topics.                                        |
| `src/story/angles.ts`                         | Pair each candidate with its data, captions, artwork and evidence.                         |
| `src/story/film.ts` and `transcript.ts`       | Connect the [decision](director.md) to the scenes and text alternative.                    |
| `src/story/chapters.ts` and `timeline.ts`     | Order supported scenes. Define the frame ranges for playback and export.                   |
| `src/story/songs.ts` and `templates/stage.ts` | Resolve the selected score, beat rate and scene boundaries.                                |
| `src/story/render.ts` and `templates/`        | Draw each scene at the requested frame for preview and export.                             |
| `src/story/draw.ts` and `layout.ts`           | Preserve the original Skyline finale and geometry.                                         |
| `src/ui/player.ts`                            | Prepare fonts, wait for a gesture and follow the audio clock.                              |
| `src/ui/exports.ts`                           | Pause on save. Manage full and per-scene files, PNG downloads, sharing and cancellation.   |
| `src/export/cards.ts`                         | Render three card designs in three formats and package them locally.                       |
| `src/export/mp4.ts`                           | Check H.264 support, draw frames, copy AAC packets and finalize the MP4.                   |

## Edit a shot

1. Read [the motion brief](../../DESIGN.md). Reproduce the case with a synthetic calendar and a recorded decision.
2. Change the relevant function in `templates/`. Compute positions from the frame, validated facts and stable seeds. Seeking must work in both directions.
3. To add a fact, follow the [director guide](director.md). Pair the opening question with its reveal. Preserve the ending and the four-scene minimum. Skip unsupported facts.
4. Run `bun run build`, `bun run artwork` and `bun run build`. The artwork script uses Sharp to encode the opening frame as lossless WebP. Compare `public/opening.webp` with the example. The generic `public/social.png` comes from the brand kit.
5. Play, mute, seek, cancel a render and export again. Inspect a single day, sparse weekdays, a leap year and a long streak.
6. Run `bun run test:e2e` and `bun run test:media` sequentially. Inspect a 12-scene film with `bun scripts/inspect-video.ts path/to/file.mp4`. For clips, pass the score ID and the one-based scene number after the path. See [the quality guide](quality.md) for WebKit.

Under **Check the numbers**, **Save comparison PNG** exports the rows in the table. If only calendar totals are available, draw the two comparison bars. Include only checked topics with matching counts. Only compare verified fix counts across two complete scans. The table and image use no encoder, audio or extra model request.

## Brand artwork and sharing

Use the same `brandCard` function for the opening, closing and share cards. The opening adds the selected question. The last 1.6 seconds of the skyline animate the plus and minus on paper. Seek to 2.8 seconds into that scene to inspect the actual calendar. Keep the final still on the skyline.

The ridge and skyline use activity levels so a public link can recreate the artwork without daily counts. It does not plot a statistic. Never request a login for that seed. The share ZIP includes three sets of three PNGs, generated in sequence. Load `client-zip` only when **Share cards** opens. Clean up object URLs and preview canvases on exit. Test a device without a video encoder.

For iPhone Safari, encode scene and comparison PNGs as blobs. Keep the object URL valid until the next save or until the player closes. Check the downloaded pixels as well as the file name. See [sharing](sharing.md) for published playback.

## Change the music

```sh
bun run music
bun run test:audio
```

Each original score lives in `scripts/music/scores.ts`. Notes use MIDI pitch and positions in beats. `synth.ts` generates stereo PCM with a deterministic noise source. `render.ts` masters each score with FFmpeg. No synthesizer runs in the browser.

The scores span 57.6 seconds each. At 100, 125 and 150 BPM, each scene contains 8, 10 and 12 beats respectively. The six sections in `arrange.ts` vary instrumentation and dynamics. A short fade protects each cut. The Skyline mix includes the original effects. `public/story.m4a` is the source for those effects. Keep provenance in `scripts/licenses.ts`.

The audio check decodes each score as mono and measures one-second windows for gaps. It also verifies loudness, peak, stereo and sample rate. Export tests compare the decoded PCM hash against the exact interval of the selected score. Each scene spans 144 frames, 230,400 samples per channel and 225 AAC packets. Copy one extra packet before intermediate cuts. Its negative timestamp lets the decoder prime the overlap without adding playback time. Check the MP4 edit list if timing drifts.

The player loads the selected mix on the first play or video export. Reuse its bytes across the preview and all clips. The preview uses a local media URL because some servers ignore byte ranges. Release that URL when the story closes.

Start the audio clock only after the opening frame is ready. Test a jump while the track is loading. Keep **Cancel** usable during the first encoder download. Muting affects playback only. Replaying and exporting must reuse the same decision. The media suites compare the first, middle and final clips with the preview and score. PNG export uses the settled frame at 60% of a scene. Test it with the video encoder disabled.

## Phone release checks

Use a physical iPhone and Android phone. Record the model, OS, browser, elapsed time, memory if available and interruptions. Test one muted viewing with a friend unfamiliar with GitHub. Ask how many days had activity and what stood out.

Check VoiceOver, reduced motion, backgrounding, cancellation, chapter taps, PNG downloads, repeat export and native sharing. Reopen the saved MP4 with sound in the phone’s file or photo app. Delete only the files created for this check.

Compare the final skyline with the original reference at equivalent positions within the last scene. Match motion by beat. Keep local comparisons under ignored `.reference/`.
