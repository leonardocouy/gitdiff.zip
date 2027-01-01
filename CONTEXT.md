# Calendar and video terms

| Term              | Meaning                                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contribution      | One action GitHub counts toward a profile calendar.                                                                                                   |
| Active day        | One date with activity. Three contributions on Wednesday still count as one active day.                                                               |
| Level             | GitHub’s display intensity from 0 to 4. Only the actual counts determine totals.                                                                      |
| Cutoff            | Last included date. Past years end December 31. This year ends today in UTC.                                                                          |
| Streak            | Consecutive active dates. Use a current run of two or more dates. Otherwise use the earliest longest run.                                             |
| Complete weekend  | Saturday and the following Sunday both fall within the calendar. Activity on either day and activity on both days are different measures.             |
| Commit            | A saved change. The short CLI result groups visible commits by the current main language of each repository.                                          |
| Merged change     | One verified merged pull request. The detailed collector counts each affected language once per change.                                               |
| Review            | In a full scan, one review submitted on someone else’s pull request within the period. A pull request can have several reviews.                       |
| Reviewed PR       | The short command counts distinct pull requests opened in the period that the viewer reviewed. The review can occur later.                            |
| Comparison        | Both periods start on January 1. Match the end month and day. Compare February 29 with February 28.                                                   |
| Marked fix        | A merged change with a `fix:` or `hotfix:` marker in the title. Count it once. The marker cannot establish who introduced a bug.                      |
| Choose topics     | A selection of topics that controls the CLI query and the eligible highlights. All available topics start selected.                                   |
| Scope             | Validated topic groups in a limited import. The current calendar is always present.                                                                   |
| Brief             | Approved topic codes and numeric summaries. It contains no names, dated activity or file content.                                                     |
| Decision          | One favorite, surprise, score and tone from eligible options, plus a short original nickname.                                                         |
| Film              | An opening, measured highlights, a reveal, a year card and the skyline. Preview and export share one decision.                                        |
| Score             | An original stereo mix spanning up to 12 scenes. Muting changes only the preview.                                                                     |
| Frame             | A drawing at an integer index. Divide by 30 for seconds. A 12-scene video uses frames 0 through 1,727.                                                |
| Scene             | An individually playable and downloadable 4.8-second section. The player derives it from 144 consecutive frames.                                      |
| Year card         | An illustrated nickname with active days, active weeks and the longest run. A single day or an excluded rhythm topic replaces the run with the total. |
| Export            | A full MP4, a scene MP4, a still PNG or nine PNG cards in a ZIP. The clip uses the same audio interval as the full video.                             |
| Cut               | One version of a film. A new cut uses the same activity unless the creator explicitly refreshes or imports again.                                     |
| Published video   | The last cut the creator chose to publish at a name and random suffix. The name carries no identity guarantee.                                        |
| Private edit link | A link with a secret fragment. Its holder can replace or remove the published video without an account.                                               |
| Visit             | A random identifier in memory for one public page load. It cannot identify a recurring visitor.                                                       |

Keep GitHub’s ISO dates in UTC. Validate the entire range before summarizing. A missing date cannot establish inactivity. A signed-in owner and a signed-out visitor can see different totals. The calendar cannot measure hours worked or the value of that work.
