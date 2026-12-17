# Change the movie

Run `bun run build` and `bun run test:media`. Install Chrome, FFmpeg and FFprobe first. Expect a decodable MP4 in `test-results`. The suite cancels one encode and retries. It uses a synthetic 2025 calendar.

1. Check [DESIGN.md](../../DESIGN.md) for cue times and safe areas.
2. Add facts in `src/calendar/summarize.ts` and select copy in `src/story/compose.ts`. Test with sparse and dense dates.
3. Put new positions in `src/story/layout.ts`. Keep every calculation independent of the previous frame.
4. Draw the scene in `src/story/draw.ts`. Use the existing easing functions in `timeline.ts`. Update the transcript.
5. Scrub both ways, then export. Check the frame at each entrance, each transition and the final hold.
6. Run `bun scripts/inspect-video.ts path/to/file.mp4` to inspect a saved file. Check dimensions, duration, frame count, pixel format, sample rate and decoding.

If the encoder is unavailable, first check the browser's H.264 support and secure context. If audio drifts, compare decoded PCM over 15 seconds. Never add a private reference, recording or calendar to fixtures.

## Phone release checks

Use a physical iPhone and Android phone. Record the model, OS, browser, elapsed time, memory if available and interruptions. Test one muted viewing with a friend unfamiliar with GitHub. Ask what a square means and how many days were active. Test VoiceOver, reduced motion, backgrounding, cancellation, repeat export and sharing. Reopen the saved MP4 with sound in the phone's file or photo app. Remove test files afterward.

The approved reference is local to the original checkout. Compare at 0, 1.5, 2.7, 5, 6.25, 7.9, 9.18, 10.7, 11.87, 12.6 and 14.6 seconds. Keep those comparisons in the ignored `.reference/` directory.
