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

  ▷ Watch an example         Import my calendar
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

## Approved film contract

Local reference files live under the ignored `.reference/` directory. Use `approved.mp4` as the visual authority, `film.js` for positions and easing, `build.cjs` for cue times and `dates.json` for local comparison. The scripts document the original render and depend on its original environment. Use the MP4 for playback. Other clones use deterministic synthetic fixtures.

Exactly **450 frames**, 1080 × 1920, 30 fps, 15 seconds. H.264, 4:2:0, AAC stereo 48 kHz. Preserve the small branch icon, year, dates and fine green progress line across all five movements. Keep key copy between y=200 and y=1330 and inside 10% side margins. Preserve the dark field, sparse dots and green glow. Use the approved visual timing, including overlapping entrances.

| Time | Action | Copy for the reference case |
| --- | --- | --- |
| 0–2.5s | Pointer taps one tile. Its neighbours light up. | One green square. One day I worked on software. |
| 2.5–5.9s | Pull back into three bands of actual weeks. Count while filling. | 309 days out of 351 this year. |
| 5.9–8.8s | Weekdays recede. Weekend tiles gather by day. | That includes 34 Saturdays and 30 Sundays. |
| 8.8–11.6s | Regroup by week, sweep the active run and outline its end. | 67 days in a row. Oct 12 – Dec 17. Still going. |
| 11.6–15s | Lift the cells into an isometric skyline. Hold the final value. | 9,643 GitHub contributions. What a year. |

The local reference covers January 1 through December 17, 2026. Never use these numbers as defaults. Each green square records a date with activity. It says nothing about hours, employment or output quality. Give “How it works” a worked example of three contributions on one day.

### Adaptation rules

- Keep dates as GitHub supplies them. Never shift calendar keys through the viewer's timezone. A partial year ends on the displayed UTC cutoff. A past year ends December 31.
- Select a real active tile from the highest available level. Empty years get “No activity visible for this year” plus change-year and import actions.
- Fit the actual number of week columns in three bands. A 54-column year needs 18 per band. Distribute odd weekend counts with integer row lengths. When both counts are zero, use the busiest month and its active days.
- Prefer an ongoing run of at least two dates for the current year. Otherwise show the longest run and its dates, breaking ties by earliest start. Only call a run current when it reaches today's cutoff. If all dates are isolated, feature the busiest day. A single active day gets its date, contribution count and a singular ending without repetitive streak claims.
- Use the same number formatter across summary and film. Fit large values by measuring glyphs and splitting labels before reducing text size. Never round the final total. Normalize skyline heights against the available vertical space.
- Keep the original click, typing, shifts and ending accent in sync. Use one pre-mixed soundtrack for the fixed timeline. Keep provenance in the project. Recheck permitted distribution before shipping audio assets.

## Reference choices

The GitHub study suggests a fine grid and a green primary action. The approved movie sets the typography and dark colors. The Letterboxd flow shows how a single object can lead each reveal. Keep the form and share path shorter than its editorial introduction. [GitHub design study](https://getdesign.md/github/design-md) · [Letterboxd year in review](https://mobbin.com/flows/b548392f-baef-4382-acf3-3f9deb8d6cc3?tab=screens)

Review with someone unfamiliar with GitHub. After one muted play, ask what a green square means and how often the person showed up. If they answer in commits or hours, revise the opening.
