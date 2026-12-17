# RetroGH · product and motion brief

**Working name.** “RetroGH” is a candidate. Keep it in one site setting. The repository is `github-wrapped`. The video header stays “GitHub / {year}”. A rename should change neither the renderer nor its snapshots.

**Promise.** Turn a year of GitHub activity into a 15-second Story that a friend can understand with the sound off. The first green square explains the unit. The last frame shows how those days added up.

## One screen to start

```text
  ▦ RetroGH                             How it works

  Your year on GitHub,
  in 15 seconds.

  GitHub username              Year
  [ octocat              ]     [ 2026 ▾ ]
  [          Make my video              ]

  ▷ Try 6 styles           Import my calendar
```

The example uses a synthetic calendar. Keep the poster visible below the form on mobile and beside it on desktop. The poster is a frame from the same renderer. Use a still until the visitor presses Play. Start with the current year, allow completed years and show the exact date range in review.

**Review.** Replace the form in place. Show a 9:16 preview, native playback controls or equivalent keyboard controls, and an expandable text summary. Put “Save MP4” within thumb reach and “Change year” next to it. Once a file exists, enable “Share” on devices that accept it. A share tap opens the device sheet. The visitor chooses the destination. Restore form values and focus on back. A new input invalidates the prior file.

**Trust.** Say “Uses activity visible on your GitHub profile.” Explain why totals may differ. A local import accepts an aggregate calendar exported with GitHub CLI. The import stays on the device. Never ask for a pasted access token. No account wall, repository names, public result pages or personal examples in the repository.

**Identity.** Build an original mark with three rounded contribution tiles ascending like the final skyline. Use a restrained graphite canvas, subtle grid and one green action. No mascot, platform logo, marketing carousel, dashboard or badges. Use a single 1px divider beneath the header. The application belongs to RetroGH. The film belongs to the person.

| Role | Value |
| --- | --- |
| Background, surface, border | `#0d1117`, `#161b22`, `#30363d` |
| Primary text, supporting text | `#f0f6fc`, `#a4afbc` |
| Primary action | `#56d364` with `#0d1117` text |
| Link and keyboard focus | `#79c0ff`, 3px outline with 3px offset |
| Calendar levels 0–4 | `#202830`, `#0b592c`, `#19853c`, `#31ae4c`, `#56d364` |
| Sweeping highlight | `#aff5b4` |
| Type | Inter variable for headings and copy, JetBrains Mono Medium for dates. Self-host Latin files with license notices. |
| Layout | 8px base, 20px mobile gutters, 48px controls, 8px control radius. Body 17px/1.5. Inputs at least 16px. |

Use semantic tokens for both CSS and canvas. Reserve low-contrast greens for the illustration. Give the same facts as text. At 320px, stack username and year if needed. At 200% zoom, allow copy and actions to wrap. Under reduced motion, open on the summary with a still and explicit Play. Keep audio under user control.

## Approved Skyline film

Local reference files live under the ignored `.reference/` directory. Use `approved.mp4` as the visual authority, `film.js` for positions and easing, `build.cjs` for cue times and `dates.json` for local comparison. The scripts document the original render and depend on its original environment. Use the MP4 for playback. Other clones use deterministic synthetic fixtures.

Exactly **450 frames**, 1080 × 1920, 30 fps, 15 seconds. H.264, 4:2:0, AAC stereo 48 kHz. Preserve the small branch icon, year, dates and fine green progress line across all five movements. Keep key copy between y=200 and y=1330 and inside 10% side margins. Preserve the dark field, sparse dots and green glow. Use the approved visual timing, including overlapping entrances.

| Time | Action | Copy for the synthetic example |
| --- | --- | --- |
| 0–2.5s | Pointer taps one tile. Its neighbours light up. | One green square. One day I worked on software. |
| 2.5–5.9s | Pull back into three bands of actual weeks. Count while filling. | 294 days out of 365 in 2025. |
| 5.9–8.8s | Weekdays recede. Weekend tiles gather by day. | That includes 30 Saturdays and 34 Sundays. |
| 8.8–11.6s | Regroup by week, sweep the active run and outline its end. | 67 days in a row. Oct 26 – Dec 31. My longest streak. |
| 11.6–15s | Lift the cells into an isometric skyline. Hold the final value. | 7,947 GitHub contributions. What a year. |

These figures belong only to the synthetic example. Keep private references in the ignored local directory. Each green square records a date with activity. It says nothing about hours, employment or output quality. Give “How it works” a worked example of three contributions on one day.

### Adaptation rules

- Keep dates as GitHub supplies them. Never shift calendar keys through the viewer's timezone. A partial year ends on the displayed UTC cutoff. A past year ends December 31.
- Select a real active tile from the highest available level. Empty years get “No activity visible for this year” plus change-year and import actions.
- Fit the actual number of week columns in three bands. A 54-column year needs 18 per band. Distribute odd weekend counts with integer row lengths. When both counts are zero, use the busiest month and its active days.
- Prefer an ongoing run of at least two dates for the current year. Otherwise show the longest run and its dates, breaking ties by earliest start. Only call a run current when it reaches today's cutoff. If all dates are isolated, feature the busiest day. A single active day gets its date, contribution count and a singular ending without repetitive streak claims.
- Use the same number formatter across summary and film. Fit large values by measuring glyphs and splitting labels before reducing text size. Never round the final total. Normalize skyline heights against the available vertical space.
- Keep the original click, typing, shifts and ending accent in sync. Offer the original mix separately and blend its accents into Green Lights. Keep provenance in the project. Recheck permitted distribution before shipping audio assets.

## Style and music

Use a six-tile row of actual final-frame details. The selected tile has a green outline and brighter name. Stack preview, style, soundtrack and save controls on phones. Keep the transcript reachable. Make the choice explicit before starting sound.

| Style | Motion and data | Type and color | Score |
| --- | --- | --- | --- |
| Skyline | Each square becomes a city block. If most days are empty, fit the full city into the frame. | Inter, graphite and calendar green | Green Lights · synth pop · 128 BPM |
| Orbit | Active dates light up a rotating sphere. Highlighted stars move onto separate paths. | Inter, midnight and lavender | Night Flight · ambient · 128 BPM |
| Arcade | A pixel powers a lightning bolt. The year fills a grid before the trophy appears. | Silkscreen, violet and cyan | New High · chiptune · 128 BPM |
| Vinyl | Daily grooves spin under a tonearm. The record splits for the highlights. | Oswald, peach and plum | Side A · funk · 96 BPM |
| Bloom | Each active month grows a flower with one petal per active date. The streak forms a wreath. | Fraunces, cream and ultramarine | First Light · acoustic · 96 BPM |
| Rally | A red racer follows a winding track. One rev bar shows each Sunday-based calendar week. | Slanted Oswald, red and asphalt | Full Tilt · drum and bass · 160 BPM |

Keep the app's controls consistent across styles. Only the canvas changes its visual language. Each preset owns its cue times. A custom track changes the sound and preserves the visuals. Every score ends at the same edit point. The audio clock drives normal and muted playback. On the public example, seek or play replaces the generated poster with live frames.

## Reference choices

The GitHub study suggests a fine grid and a green primary action. The approved movie sets the typography and dark colors. The Letterboxd flow shows how a single object can lead each reveal. Keep the form and share path shorter than its editorial introduction. [GitHub design study](https://getdesign.md/github/design-md) · [Letterboxd year in review](https://mobbin.com/flows/b548392f-baef-4382-acf3-3f9deb8d6cc3?tab=screens)

Review with someone unfamiliar with GitHub. After one muted play, ask what a green square means and how often the person showed up. If they answer in commits or hours, revise the opening.
