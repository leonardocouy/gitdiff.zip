# 1. Render in the browser

We need the same film for preview and download. Imported calendars must stay on the device.

Use one Canvas 2D renderer, an integer frame number and a validated story. Preview follows the audio clock, including during muted playback. A tap starts the music. Export advances exactly one frame at a time. Backpressure from the encoder controls the speed. Mediabunny writes AVC and copies the stereo AAC packets. The last packet ends at the edit boundary.

Load the encoder only on **Export full MP4** or **Export scene**. Probe H.264 at 1080 × 1920 before requesting the sound mix. On failure, keep the transcript, summary and playback controls. Use a fresh tap for native file sharing. Revoke all file URLs when the visitor leaves the review.

The story uses consecutive 144-frame intervals. Each interval spans 4.8 seconds and contains 225 complete AAC packets. Draw at the original frame index and rebase both media tracks to zero for a single scene. Preserve one preceding audio packet for decoder overlap. Each PNG uses the same settled frame as a paused jump.

On December 17, 2026, Chrome on macOS rendered the synthetic example in a 390 × 844 viewport. Cancellation past frame 100 and retry worked. FFprobe reported 450 frames and 15.000 seconds on both tracks. FFmpeg decoded the entire file. The first 15 seconds of decoded audio matched the approved mix byte for byte.

The original effects-only Skyline scored 0.995112 full-frame SSIM across 450 frames against the approved video. The [current design](../../DESIGN.md) keeps the Skyline finale and uses one agent-directed sequence.

Chrome and WebKit on macOS each passed exports for all eight scores. The media suite checks decoded audio against each source. It also compares five decoded video frames with the preview.

These are desktop results. Physical iOS and Android verification remains a release check. A separate rendering service would change the privacy policy and operating cost. Revisit it only with device evidence and an explicit decision.

[WebCodecs support check](https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder/isConfigSupported_static) · [Mediabunny output](https://mediabunny.dev/guide/writing-media-files) · [File sharing](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)
