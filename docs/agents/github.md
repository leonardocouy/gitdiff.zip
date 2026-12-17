# Check calendar sources

Run `bun test tests/unit/github.test.ts tests/unit/import.test.ts`. A current year may end today. Missing dates, bad labels and inconsistent totals must fail.

- `src/pages/api/calendar.ts` reads a same-origin JSON POST and applies the Worker rate limiter. Use a JSON request body of at most 1 KiB. The page never puts handles in a URL.
- `src/server/github.ts` uses the signed-out contribution page and a fixed English language header. Match the date cells to tooltip IDs. Sort by ISO date. Compare their sum with the heading. Leave dates in UTC.
- `src/calendar/validate.ts` enforces contiguous dates and coherent levels. A missing account, a limited request and a changed document must produce distinct errors. On a 429, honor Retry-After.
- `src/calendar/command.ts` defines the aggregate GraphQL export for both the app and the local script. The copied Bash or Zsh command creates an owner-only file after a successful query. It refuses to replace an existing file. `src/calendar/import.ts` validates the local file.

## Check the two views

1. Open the signed-out profile and select an active year. Compare its total and a sample of dates to the review. Check a profile with private contributions visible, a profile with them hidden and a year without activity.
2. For your own calendar, verify `gh auth status`, then run `bun run calendar 2025`. This creates a restricted `calendar-2025.json` file and refuses to overwrite an existing file.
3. Choose **Import my calendar**. Check the year, load the file and verify the date range. Watch the browser network panel. No request should contain imported data.
4. Remove the local export when finished. Never add a real calendar or account response to tests, reports or logs.

If the totals differ, check the cutoff, viewer, visibility settings and GitHub processing delay. If GitHub changes the markup, update a synthetic failing fixture before changing the parser. Never configure a user's CLI token on the Worker.
