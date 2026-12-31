# 2. Keep the signed-out and owner views separate

A profile can show counts from private repositories. The account owner can see a different distribution of activity. On December 17, 2026, a fresh owner export and signed-out calendar had equal totals. Their counts differed on 134 dates. An earlier approved snapshot differed in total, too.

Use GitHub's signed-out contribution calendar for the **Username** option. Send only a validated handle and year to a fixed GitHub path. The Worker sends no login, cookies or authorization. It reads dates, levels, accessible count labels and the total, then discards the page. This avoids giving a public service the developer's private GitHub permissions.

The HTML format is undocumented. A change in headings, dates or totals must stop the lookup. Never convert a fetch error into a zero. Test a signed-out profile after a GitHub change. A stable API with a dedicated public-only identity would need the same visibility checks.

For a personal result, export GitHub's GraphQL `viewer` calendar with GitHub CLI. Paste the JSON or open the file locally. The export omits the account, access token and repository names. The browser reads dates, levels, counts and optional language and change statistics. The year starts on January 1 and ends on the UTC cutoff or December 31.

Both inputs use the same [director](../agents/director.md). The browser sends summary counts, sample sizes and topic codes to the Worker for selection. Names, calendar rows and files stay out of this request.

[How GitHub counts contributions](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile) · [Changing profile visibility](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/showing-your-private-contributions-and-achievements-on-your-profile) · [GitHub GraphQL](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql)
