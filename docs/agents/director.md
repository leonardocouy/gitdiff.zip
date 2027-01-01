# Direct one personal video

One submission produces one film. The browser selects supported facts and builds the sequence in `src/story/chapters.ts`. The opening sets up the chosen surprise. The year card, skyline and sign-off close the film.

## Topic selection

Start with all supported facts. `src/story/focus.ts` limits the eligible features and reveals to checked topics. The director still picks the story and music. Checkboxes only change the candidate set.

Calendar totals and active dates in aggregate always provide context. With Daily rhythm off, omit streaks, peaks, weekend scenes and the longest run on the year card. With Year over year off, omit every prior value, including language growth and earlier review totals.

When no standalone favorite remains, `overview` uses the existing active-day scene. A clear language leader, pull requests or a year comparison can supply the reveal. Never repeat the chosen reveal as an earlier chapter. If nothing qualifies, explain the missing evidence before calling OpenRouter.

**Change topics** keeps the local import and revokes old downloads. Starting a new cut makes a new request. The story title must follow the offered topics. Keep all name and number placement in the renderer.

## Change the choice set

1. Add a synthetic counterexample to `tests/unit/angles.test.ts`. Include a partial sample or a tie.
2. Build each candidate in `src/story/angles.ts` from validated facts. Bind its text, evidence and drawing marks to the same inputs.
3. Define topic codes in `src/story/director.ts`. Keep names, arbitrary text, dates, paths and daily data outside `Brief`.
4. Map the new topic to a closing line, scene and transcript. Give the system prompt the topic’s meaning and denominator.
5. In `tests/e2e/stories.spec.ts`, inspect the actual POST body. Check an unsupported reply and a retry. Run the media suite.

## Contract

**Create my video**, **Try another cut** and **Refresh activity** request a decision. Reopening a link replays the published choice. The example uses a recorded decision over synthetic inputs. The browser sends JSON to `POST /api/direct` with no credentials or referrer. The Worker enforces the same-origin check, a 1 KiB limit and a rate limit of eight requests per minute per connecting IP.

| Field                     | Meaning                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------- |
| `active`, `days`, `total` | Active dates, dates covered and contributions.                                        |
| `previousSong`            | For another cut, exclude the current track from the schema and the accepted response. |
| `restricted`              | Optional count of contributions whose details are restricted in the short CLI result. |
| `favorites`               | Languages, projects, month, weekend activity or basic calendar context.               |
| `surprises`               | Language highlights, PRs, comparisons, repairs, reviews or rhythm.                    |
| `count`, `of`             | Relevant count and its denominator when available.                                    |
| `before`, `priorOf`       | Comparable counts in the prior period.                                                |
| `peak`, `pool`            | Largest weekday count and size of the source pool when a sample was taken.            |

The Worker sends that brief to `openai/gpt-6-luna` through OpenRouter. Use the [fixed schema](https://openrouter.ai/docs/guides/features/structured-outputs) and [zero-retention routing](https://openrouter.ai/docs/guides/features/zdr). Reject extra fields. The output contains a supported favorite, surprise, score choice, tone and a creative title.

The default score is **Full Tilt** (drum and bass, 150 BPM). The director can choose another track when it fits the reveal better. The Worker resolves the explicit `default` choice to the same song ID that the example uses. Missing or unknown scores invalidate the decision. Both the Worker and browser validate the decision.

For another cut, omit the current reveal when alternatives exist. Use the full brief in the creator and only published scenes on a reopened [edit link](sharing.md).

The title is the only free text. Allow two to four words and at most 26 characters. Reject digits, markup, newlines and links. The title names the card. Keep it separate from factual captions. Only the browser maps a language to its name, supplies the dates and computes all displayed values.

No raw model output belongs in the page, console, PostHog or error response. Keep tokens, account names and change titles outside the prompt. The Worker makes one bounded call. A timeout or invalid response leaves the visitor’s input available for a deliberate retry. Playback, export and sharing reuse the same film.

For examples with real provider decisions and fictional data, see the [gitdiff.zip focus checks](../releases/2026-12-18-gitdiff.md#focus-and-privacy).

The [model study](../research/2026-12-17-story-bench/README.md) measured short writing tasks. It informed the model choice. It does not predict cost or latency for this decision schema.

Three authorized trials on December 18, 2026 used fictional numbers and the five-field response. All three passed validation. The provider reported a combined cost of $0.0002376. The requests took 8,679 ms, 976 ms and 773 ms. These measurements preceded the prompt change that gives unusual growth more weight. Do not use them as a service guarantee.

For a `pulls` reveal, `opened`, `merged` and `issues` provide separate counts. Use the available merge count, then opened PRs or issues for the lead. Openings and merges can overlap. Do not add these counts.

## Checks without charges

```sh
bun test tests/unit/director.test.ts tests/unit/openrouter.test.ts tests/unit/angles.test.ts tests/unit/chapters.test.ts tests/unit/focus.test.ts
bun run build
bun run test:e2e
```

The Playwright fixture intercepts the director endpoint, including release smoke tests. Keep ordinary tests independent of provider credentials. Check a live decision only in a session authorized for that use. Do not collect network traces of real activity.
