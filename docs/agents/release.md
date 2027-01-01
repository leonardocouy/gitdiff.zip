# Release and recover a Worker

Every push to `main` starts [Release](../../.github/workflows/release.yml). A merge can publish to production. For a manual release, confirm the target and run `bun run verify` on a clean local build. Read the [quality checks](quality.md). Staging is public to anyone with the URL. Its pages and robots rules discourage indexing.

See the [December 17 staging report](../releases/2026-12-17.md) for measured results and version history. Read current traffic from Cloudflare before any switch.

## Targets

| Target     | Worker                   | Configuration                                                         |
| ---------- | ------------------------ | --------------------------------------------------------------------- |
| Local      | Loopback preview         | No credentials for tests or the example. Local audits allow indexing. |
| Staging    | `github-wrapped-preview` | HTTPS origin, `noindex` and staging events.                           |
| Production | `github-wrapped`         | Approved HTTPS origin, crawlable pages and production events.         |

Before the first release or any schema change, apply the [D1 migrations](sharing.md#database-setup) to each target separately. Verify staging first. Rolling the Worker back leaves D1 unchanged.

Use `src/config/deployment.ts` and `cloudflare.config.ts` as the source of truth. The product name is gitdiff.zip. Keep the existing Worker identifiers. Before production, confirm the origin, routing and [phone results](video.md#phone-release-checks). The production build uses the `SITE_URL` hostname as its [Worker custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). It disables `workers.dev` for production. Staging uses only its `workers.dev` address.

| Setting                                         | Owner and purpose                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DEPLOY_TARGET`                                 | Release operator or workflow input. Choose staging or production explicitly.                                                                           |
| `SITE_URL`                                      | Release operator or environment variable in GitHub Actions. Use the exact HTTPS origin.                                                                |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Protected deployment environment for CI. Use the intended account and minimum Worker release permissions. Local users can use their authenticated CLI. |
| `POSTHOG_PROJECT_TOKEN`                         | Worker secret. A local bootstrap can read the linked project through Hog. Hosted releases inherit it.                                                  |
| `OPENROUTER_API_KEY`                            | Worker secret for the director. Supply it only for local bootstrap or key rotation. Hosted releases inherit it.                                        |
| `GITDIFF_INGEST_KEY`, `GITDIFF_DIRECTOR_KEY`    | Internal to the deployment child process. Keep only the placeholder in `scripts/worker-secrets.env`.                                                   |
| `BASE_URL`                                      | Browser test runner. The preview runner and smoke script set it.                                                                                       |
| `PORT`                                          | Optional local Compose port.                                                                                                                           |

## Staging

```sh
export DEPLOY_TARGET=staging
export SITE_URL=https://github-wrapped-preview.leofcouy.workers.dev
bunx cf --version
worker=$(bun scripts/target.ts)
bunx cf workers deployments list --worker "$worker" | jq '.deployments[0] | {created_on,versions}'
bun run check
bun run test:e2e
bun run test:media
bun --env-file="$HOME/.env.openrouter" run deploy --from-hog
```

Verify a local, pinned CLI. Record the current 100% version as `PREVIOUS`. A first deployment has no rollback target. Stop if another release or a traffic split is active. Review the Worker name, canonical URL, rate limits, assets and both hidden secrets. Never paste credential values.

```sh
bun --env-file="$HOME/.env.openrouter" run deploy --from-hog --publish
bun run smoke
```

Use the same checkout and prebuilt output for both steps. The deployment script rejects mismatched targets. It uses `bunx cf deploy --prebuilt` and defaults to a dry run. Omit `--from-hog` when the release environment supplies the secret. Only the deployment step needs credentials.

Check all four public routes, the example with sound, a signed-out public lookup, the downloaded MP4 and [staging events](analytics.md). The smoke test uses a public fixture and disables analytics in production. Before lookup, Chrome compares the deployed pages, scripts, fonts and audio with `index.html`, `example.html`, `gitdiff.mjs`, `_astro/*`, `music/*` and `story.m4a` in the same prebuilt output. It waits for matching content and an enabled form. Any lasting difference fails the check. The lookup and export each run once.

During the rehearsal, a new page reached the edge before its script. Read the [Cloudflare version skew guide](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/) and [Vite guidance for dynamic imports](https://vite.dev/guide/build#load-error-handling). If the form stays disabled, check its module request. Keep the last verified build and version until checks pass.

## Production

Confirm that the zone is active and the hostname has no other service. Cloudflare manages the DNS record and certificate when it attaches the domain. For a fork, choose your own zone, Worker names and analytics project before deploying.

```sh
export DEPLOY_TARGET=production
export SITE_URL=https://gitdiff.zip
bunx cf zones list --name gitdiff.zip | jq '.[] | {name,status}'
bun run build
bun --env-file="$HOME/.env.openrouter" run deploy --from-hog
```

Check the current deployment and save its version as in staging. Confirm that the dry run lists `github-wrapped` and `gitdiff.zip`. Publish the same build with `--publish`. Verify HTTPS and run `bun run smoke`. Check a live decision with synthetic counts. Never use an imported calendar as a release fixture.

The gitdiff.zip zone redirects HTTP to HTTPS. A single redirect rule sends `www.gitdiff.zip` to the same path and query on the apex. A proxied `www` CNAME points at `gitdiff.zip`. The Worker owns the apex.

Disable automatic Cloudflare Web Analytics for this zone. It injects another script into HTML served to browsers. The release check must match the build without changing the content security policy. If the bytes differ, compare a request with `Accept: text/html` against the generated HTML. After confirming the injected beacon and the target zone, apply `bunx cf zones rum edit --zone gitdiff.zip --value off` and verify the response again.

## Restore an existing version

Use the verified version from this Worker. Inspect current traffic first to avoid overwriting a later release. If the prior secret or bindings are incompatible, resolve the difference before recovery. Do not bypass deployment checks.

```sh
bunx cf workers deployments list --worker "$worker" | jq '.deployments[0].versions'
versions=$(jq -cn --arg id "${PREVIOUS:?Supply the verified version}" '[{version_id:$id,percentage:100}]')
bunx cf workers deployments create --worker "$worker" --strategy percentage --versions "$versions" --dry-run
```

After reviewing the target and version, repeat the last command without `--dry-run`. Recheck traffic. For every switch, run the smoke test against the build for that version and origin. Record versions, source revisions, time and result. For a rehearsal, restore the new verified version and check again. Unset release variables before local Lighthouse checks.

## Repository workflow

1. Pull requests run [Verify](../../.github/workflows/ci.yml) without deployment credentials. Each push to `main`, including a squash merge, starts Release and calls Verify once. Both the quality and Docker jobs must pass.
2. Release builds for production, runs browser and MP4 checks, then dry-runs a version upload. It serializes runs for the same environment. An active rollout can finish its smoke test and recovery.
3. The [release script](../../.github/scripts/release.sh) records the version serving all traffic. It uploads the tested build, checks both inherited secrets and selects the exact version from the upload receipt. Only the current `main` commit can switch production traffic.
4. The smoke test compares deployed assets, checks the public routes and a missing D1 link, loads a public GitHub calendar and downloads an MP4. It intercepts the AI response and disables production analytics. Verify a live decision separately with fictional counts.
5. If the smoke test fails, Release restores the previous version only while the failed version still serves all traffic. Inspect the run summary and current traffic after a failure. For a split, an intervening deployment or a rejected restore, follow [manual recovery](#restore-an-existing-version).

Use **Actions → Release → Run workflow** for a staging rehearsal or a production retry. Select `main` for production. Revert a faulty commit through a pull request to keep the next release from shipping it again. Run `bash tests/release/traffic.sh` with Bash and jq to test the switch and rollback offline.

### GitHub environments

Restrict the `production` environment to the `main` branch. Set `SITE_URL` to `https://gitdiff.zip`. Store `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` as environment secrets. Give the account token [Editor access to the individual Worker](https://developers.cloudflare.com/workers/authorization/workers/) only. Rotate it before expiry. Use separate credentials and the preview origin for `staging`.

Hosted releases require an existing Worker with both runtime secrets and one version serving 100% of traffic. They leave custom domains and routes unchanged. Use the local commands above to bootstrap a Worker, rotate runtime secrets or change routing. Forks must configure their own targets before dispatching a release.
