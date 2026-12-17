# Calendar and video terms

| Term         | Meaning                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Contribution | One action GitHub counts toward a profile calendar. Its exact type is outside this dataset.                                          |
| Active day   | A date with at least one visible contribution. Three contributions on one date give one active day.                                  |
| Level        | GitHub’s display intensity from 0 to 4. A higher level changes the illustration. Totals use the actual counts.                       |
| Cutoff       | The last included date. A past year ends December 31. The current year ends today in UTC.                                            |
| Run          | Consecutive active dates. A current run reaches today. Show it if it has at least two dates. Otherwise use the earliest longest run. |
| Highlight    | The active Saturdays and Sundays. If neither has activity, use the month with the most active dates.                                 |
| Story        | Calendar facts, selected highlights, labels and positions shared across styles.                                                      |
| Style        | The animated presentation. Skyline is the original. Styles select a default soundtrack.                                              |
| Soundtrack   | A 15-second stereo mix. The preview mute button affects only playback.                                                               |
| Frame        | One canvas drawing at an integer index from 0 through 449. Divide by 30 for seconds.                                                 |
| Export       | A finished MP4. Download and share each require a separate action.                                                                   |
| Visit        | A random identifier held in memory for one public page load. It cannot identify a recurring visitor.                                 |

Keep the ISO dates GitHub supplies. Never convert them to local midnight. Validate the entire range before summarizing. A missing or hidden date cannot establish inactivity.

A signed-out profile and a signed-in owner may see different counts. A calendar cannot tell us how many hours someone worked or how valuable their work was.
