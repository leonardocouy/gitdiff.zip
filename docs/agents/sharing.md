# Sharing and recuts

## Decide what changes

| Action                  | Data used                                            | Effect                                                                     |
| ----------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- |
| Try another cut         | Current facts and previous track code                | Add a private preview. Change the track and, when possible, the reveal.    |
| Refresh activity        | New public lookup for the selected username and year | Add a private preview. For CLI activity, import new output instead.        |
| Publish link            | The selected cut                                     | Create a new public link. The optional prefix is unverified.               |
| Replace published video | Chosen cut, private key and current revision         | Keep the same address and advance its revision.                            |
| Unpublish → Remove link | Private key and current revision                     | Delete the record. Existing downloads and third-party previews may remain. |

Keep the player, transcript, MP4 and PNGs on the same cut. Closing a cut releases its player, object URLs and pending exports. Comparing cuts does not call GitHub or the director. Drafts are local to this preview.

## Data flow

1. `src/ui/studio.ts` owns the drafts and current selection. `src/story/recut.ts` offers only published highlights after reopening a link.
2. `src/ui/share.ts` requires confirmation before any write. `src/story/publication.ts` selects scene data, the year, heatmap levels, run position and track. Keep raw imports, daily counts, unused evidence, other cuts and file bytes out. A displayed statistic can include a date and its count.
3. `src/pages/api/recaps.ts` accepts same-origin JSON up to 12 KiB. `src/server/publication.ts` validates the complete display record. `PUBLISH_LIMIT` allows 10 writes per minute per connecting IP.
4. `src/server/recaps.ts` assigns a random 12-character suffix. The database stores the SHA-256 digest of the independent browser-generated edit key. Require both the key and the revision for PUT and DELETE. A conflict returns 409 without modifying the link.
5. `src/pages/[slug].astro` reads the latest cut and renders the transcript. Playback uses the same local renderer as the creator. Skip analytics, GitHub and OpenRouter on reads. Use `#scene=2` for a one-based scene shortcut.
6. The social preview route renders a 1200 × 630 PNG from the current revision. Old revisions and deleted links return 404. Keep the renderer and its fonts out of client scripts. Keep these pages out of the sitemap and send no-store and noindex headers.

The edit link carries its key in a URL fragment. `src/ui/library.ts` clears the fragment and saves the key locally under `gitdiff:edit:<slug>`. If storage fails, surface the private link immediately. Exclude the key from share targets, metadata, logs and events. Never put a real edit link in an issue, screenshot or test artifact.

## Database setup

Local dev and preview apply migrations automatically. Automated previews use isolated temporary storage. A fork needs separate D1 databases for staging and production. Use `bunx cf d1 create <name>` and update the IDs in `src/config/deployment.ts`.

Before a release, check the selected account, target database ID and pending SQL. Apply staging first. Use the production ID only after staging passes. These commands change the selected remote database.

```sh
bunx cf d1 migrations list "$DATABASE_ID"
bunx cf d1 migrations apply "$DATABASE_ID"
bunx cf d1 migrations list "$DATABASE_ID"
```

Keep schema changes compatible with the previous Worker during traffic switches. The release job checks the binding before switching traffic. Its smoke test checks a missing link against the live database without writing a video.

## Verification

Run `bun run check` and `bun run test:e2e`. The Worker suite checks replacement, stale writes, access control and social images. The browser suite uses separate creator and guest contexts, including a device without clipboard or local storage. Use fictional data. Delete staging test links after verification.
