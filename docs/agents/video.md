# Change the video

Run `bun run build` and `bun run test:media` with Chrome, FFmpeg and FFprobe installed. Expect playable synthetic MP4s under `test-results/`. Keep real calendars and exports outside tests.

## Follow a frame

| Starting point                             | Responsibility                                                                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `src/calendar/summarize.ts`                | Count dates, weekends and runs.                                                    |
| `src/story/compose.ts` and `transcript.ts` | Choose the facts and write their accessible version.                               |
| `src/story/styles.ts`                      | Pair the style, font, soundtrack and beat rate. Parse the optional mix fragment.   |
| `src/story/render.ts`                      | Select a deterministic renderer for both preview and export.                       |
| `src/story/draw.ts` and `layout.ts`        | Preserve the original Skyline motion and geometry.                                 |
| `src/story/templates/stage.ts`             | Draw shared captions for the other five films. Define chapter boundaries in beats. |
| `src/ui/player.ts`                         | Prepare fonts and follow the audio clock. Wait for a gesture.                      |
| `src/export/mp4.ts`                        | Check H.264 support, draw frames, copy AAC packets and finalize the MP4.           |

## Edit a shot

1. Check [the design brief](../../DESIGN.md) for safe areas. Reproduce your case with a synthetic calendar.
2. Change the relevant function in `templates/`. Compute positions from the frame time, validated dates and stable seeds. Seeking must work in both directions.
3. For a new style, register the preset and renderer. Add a lead, score and font. Update the template grid and tests for the new count.
4. Call `bun run build`, `bun run artwork` and `bun run build`. Artwork uses the same synthetic example as the page. Review the stills, thumbnails and social card.
5. Play, mute, seek, switch styles, cancel a render and export again. Inspect a single day, sparse weekdays, a leap year and a long streak.
6. Run `bun run test:e2e` and `bun run test:media`. Check a file with `bun scripts/inspect-video.ts path/to/file.mp4`. See [the quality guide](quality.md) for WebKit.

## Change the music

```sh
bun run music
bun run test:audio
```

Each original score lives in `scripts/music/scores.ts`. Notes use MIDI pitch and positions in beats. `synth.ts` generates stereo PCM with a deterministic noise source. `render.ts` masters each score with FFmpeg. No synthesizer runs in the browser.

The scores span exactly 15 seconds. At 96, 128 and 160 BPM, that gives 24, 32 and 40 beats respectively. Preserve the durations and the end fade. The Skyline mix includes the original effects. `public/story.m4a` also remains independently selectable. Keep provenance in `scripts/licenses.ts`.

The audio check decodes each score as mono and measures one-second windows for gaps. It also verifies loudness, peak, stereo and sample rate. Export tests compare the decoded PCM hash against the chosen source over 15 seconds. Check the edit list and last packet if timing drifts.

Start the audio clock only after the opening frame can be drawn. Keep **Cancel** usable during the first encoder download. A style change resets the preview and selects its track. A song change keeps the style. Either invalidates a completed file. Muting changes playback only. A fragment like `#orbit/vinyl` carries a style and soundtrack, never dates or a handle.

## Phone release checks

Use a physical iPhone and Android phone. Record the model, OS, browser, elapsed time, memory if available and interruptions. Test one muted viewing with a friend unfamiliar with GitHub. Ask what a square means and how often the person worked.

Check VoiceOver, reduced motion, backgrounding, cancellation, repeat export and native sharing. Reopen the saved MP4 with sound in the phone’s file or photo app. Delete only the files created for this check.

The approved film is local to the original checkout. Compare Skyline with **Original effects only** at 0, 1.5, 2.7, 5, 6.25, 7.9, 9.18, 10.7, 11.87, 12.6 and 14.6 seconds. Keep comparisons under ignored `.reference/`.
