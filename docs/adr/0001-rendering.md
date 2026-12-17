# 1. Render in the browser

We need the same film for preview and download. Imported calendars must stay on the device.

Use one Canvas 2D renderer, an integer frame number and a validated story. Preview follows the audio clock, including during muted playback. A tap starts the music. Export advances exactly one frame at a time. Backpressure from the encoder controls the speed. Mediabunny writes AVC and copies the stereo AAC packets. The last packet ends at the edit boundary.

Load the encoder only on **Save MP4**. Probe H.264 at 1080 × 1920 before requesting the sound mix. On failure, keep the transcript, summary and playback controls. Use a fresh tap for native file sharing. Revoke the old file URL when the user changes the mix or leaves the review.

On December 17, 2026, Chrome on macOS rendered the synthetic example in a 390 × 844 viewport. Cancellation past frame 100 and retry worked. FFprobe reported 450 frames and 15.000 seconds on both tracks. FFmpeg decoded the entire file. The first 15 seconds of decoded audio matched the approved mix byte for byte.

Chrome and WebKit on macOS each passed six matched styles and one custom mix. The media suite checks the decoded audio against each selected source. The original effects-only Skyline scored 0.995112 full-frame SSIM across 450 frames against the approved video.

These are desktop results. Physical iOS and Android verification remains a release check. A separate rendering service would change the privacy policy and operating cost. Revisit it only with device evidence and an explicit decision.

[WebCodecs support check](https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder/isConfigSupported_static) · [Mediabunny output](https://mediabunny.dev/guide/writing-media-files) · [File sharing](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share)
