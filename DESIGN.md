# gitdiff.zip · product and motion

Turn a GitHub year into a story a friend can follow with sound off. Show the difference between active days and contributions. Give the opening question a personal answer.

## Creator

```text
  gitdiff.zip                                   How it works   Privacy   [GitHub mark]
  2026 ▾  /  GITHUB RECAP
  Your year
  in code.                                        +
  Turn your GitHub activity into a video with music.       ▦
                                                     −     ▦▦
  GitHub CLI     Username        Watch example             ▦▦▦
  Sign in to GitHub CLI, then run this in your terminal.
  [ $ gh api graphql …                Copy ]             ▦▦▦▦▦
    Choose topics                  All selected ▾         ▦▦▦▦▦▦▦▦▦▦
  Paste command output              Choose file        ▦▦▦▦▦▦▦▦▦▦▦▦▦▦▦▦
  [                                         ]
  [           Create my video  →              ]
```

Use the current UTC year by default. In January, show the year that just ended. Put the collapsible topic selector under the read-only command. Preserve a visible **Username** option. Keep the decorative pixel ridge beside the form on large screens and below it on small screens.

All available checkboxes start selected. The **Select all** checkbox shows a mixed state for subsets. With no topics selected, disable copying and creation. Update the terminal and file commands together. Avoid guessing when a topic lacks evidence.

Keep one player. Tap the edges, press an arrow key or choose a scene from **Video transcript**. Start sound only after a gesture. Let **Change topics** reuse the import. **Change year** clears the data and focuses the year control.

Use only the GitHub mark for the repository link in the header at all widths. Give the link an accessible name. Keep the MIT license, issue chooser and contribution guide in the footer. Open these links in a new tab so the current import stays available.

## Identity

Use the supplied vector geometry. The upper minus and lower plus form a diff. Keep at least one bar height of clear space around the mark. Use the standalone mark where the wordmark would be narrower than 120 px. All logos and fonts load from the same origin.

| Role | Value |
| --- | --- |
| Ink | `#061710` for the background and text on mint |
| Pine | `#103C2B` for surfaces and the middle ridge |
| Leaf | `#218649` for active shapes and outlines |
| Mint | `#52EF89` for actions, focus, numbers and the cover |
| Paper | `#F1F8ED` for primary text and the closing card |
| Titles | Inter Tight 900, tracking −0.026 em |
| Body | Inter Tight 500, 16 px with 24 px line height |
| Data | IBM Plex Mono Medium, 14 px or larger for interface text |

Share tokens from `src/story/theme.ts` with the page and renderer. Use the local WOFF2 fonts and preserve both SIL notices. Keep a visible outline on keyboard focus. Use touch targets of at least 44 px. Verify 320 px screens, 200% text and reduced motion. Show meaningful facts in the transcript.

The ridge is decorative. It uses a stable seed derived from local counts. Its peaks have no statistical meaning. The skyline represents actual dates. Use a lit block for every active date, including low counts.

## Sharing and recuts

Keep the video visible when switching cuts. Highlight the selected cut and label the published version. Show the reveal, title and track on each card. Keep the public action separate from file export.

Use a centered dialog on desktop and a bottom sheet on phones. Show the chosen cut before publishing. Keep the public URL and scene shortcut together. Put private editing and removal under **Manage link**. See the [sharing guide](docs/agents/sharing.md).

## Share cards

Each ZIP contains a cover, active-day count and sign-off in three sizes. Story is 1080 × 1920, feed is 1080 × 1350 and wide is 1200 × 630. Keep names out of file paths. Use the same drawing functions in the video and the ZIP. The static link preview uses the generic 2026 artwork. Review it when the edition changes.

## One film, up to twelve scenes

Use 1080 × 1920 at 30 fps. Each 4.8-second scene has 144 frames. A full set has 1,728 frames and lasts 57.6 seconds. Deliver H.264, 4:2:0, stereo AAC at 48 kHz. Keep the wordmark, year, date range and progress line on the dark scenes. Center captions within 80% of the width. Leave space for sharing controls at the bottom.

The [director](docs/agents/director.md) chooses a favorite, a surprise, a tone and a score. It gives the illustrated year card a short nickname. The browser builds the script from the same evidence that supplies the drawings. Smaller calendars skip unsupported topics. Open with “You made a diff.” and the chosen hook. Follow the reveal with the year card and skyline. Close with “See you next push.”

| Example scene | Motion | What the viewer learns |
| --- | --- | --- |
| Opening | The mint cover rises above a growing pixel ridge. | Which language took off? |
| First day | Split flaps settle on the date. | My first active day was January 1. |
| Active days | A chip unfolds into my calendar. | 294 days active on GitHub. About 6 days a week. |
| Peak month | A bank of meters lights up. | December had 1,223 contributions. |
| Streak | The squares light up in sequence. | 67 days in a row. |
| Weekends | Two paths meet at a counter. | 22 of 52 weekends with activity on both days. |
| Pull requests | The columns fill in order. | 24 projects accepted my changes. |
| Reviews | A lens moves across the code. | 316 code reviews across 246 proposed changes. |
| Languages | Ranked bars reveal language symbols. | My top 5 languages across 348 code changes. |
| Fixes | A radar sweep finds the peak day. | 83 of 348 merged changes were marked as fixes. |
| Year over year | Paired bars compare the same dates. | 2.6× as many contributions as in 2024. |
| Breakout | The terminal reveals Python. | 12× as many Python changes. |
| Year card | A custom pixel character blinks on a foil card. | Side Quest Specialist. |
| Total | The skyline rises. The plus and minus slide into place on paper. | 7,947 GitHub contributions across 294 days. |

A public calendar can instead feature a milestone, busiest weekday or peak day. A detailed history can reveal a language absent last year, a pair of languages or a review habit. Skip comparisons without matching coverage.

### Motion and music

| BPM | Beats per scene | Scores |
| --- | --- | --- |
| 100 | 8 | Side A, First Light |
| 125 | 10 | Green Lights, Sweep, New High, Night Flight, Call Back |
| 150 | 12 | Full Tilt |

Use Full Tilt by default. The director can choose another track when the story calls for it. A comparison image combines the calendar, pull requests and review activity for matching years. Keep sampled fixes out of this image.

The preview uses the audio clock even when muted. Move the sound to the next downbeat when skipping scenes. Paused navigation shows the settled image. Playback starts at the beginning of that scene. Frame scrubbing still shows the exact requested frame.

Keep all motifs in the same palette. Use a symbol’s silhouette and one internal detail to distinguish languages at phone size. See the [motion study](docs/research/2026-12-17-language-shapes.md).

### Adaptation rules

- Use GitHub’s date keys. End a partial year at the displayed UTC cutoff. Compare the same periods across years.
- Treat an active day as a date with one or more contributions. Never infer hours or productivity.
- Offer only supported facts. Mark samples, restricted details and language scope in **Check the numbers**. A fix label cannot establish a bug count.
- For a single date, use the first-day story if daily rhythm is selected. For isolated dates, use an actual busiest day. Keep singular labels grammatical.
- Measure glyphs before shrinking text. Format the final total exactly. Normalize the city’s height to fit sparse and dense calendars.
- Keep the original Skyline reference in the ignored `.reference/` directory. Use synthetic fixtures elsewhere.

## Reference choices

[Spotify’s 2026 recap](https://newsroom.spotify.com/2026-12-02/2026-wrapped-user-experience/) inspired a sequence of distinct discoveries and a collectible card. The GitHub study suggests a fine grid and a green primary action. The supplied gitdiff.zip identity sets the type, colors, wordmark and ridge. The Letterboxd flow shows how a single object can lead each reveal. Keep the form and share path shorter than its editorial introduction. [GitHub design study](https://getdesign.md/github/design-md) · [Letterboxd year in review](https://mobbin.com/flows/b548392f-baef-4382-acf3-3f9deb8d6cc3?tab=screens)

Review with someone unfamiliar with GitHub. After one muted play, ask how often the person showed up and what surprised them. If they confuse days with contributions, revise the captions.
