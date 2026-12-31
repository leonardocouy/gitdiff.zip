# Release and recover a Worker

Start with `bun run verify` on a clean local build. Read the [quality checks](quality.md) and confirm authorization for the target. Staging is public to anyone with the URL. Its pages and robots rules discourage indexing.

See the [December 17 staging report](../releases/2026-12-17.md) for measured results and version history. Read current traffic from Cloudflare before any switch.

## Targets

| Target     | Worker                   | Configuration                                                         |
| ---------- | ------------------------ | --------------------------------------------------------------------- |
| Local      | Loopback preview         | No credentials for tests or the example. Local audits allow indexing. |
| Staging    | `github-wrapped-preview` | HTTPS origin, `noindex` and staging events.                           |
| Production | `github-wrapped`         | Approved HTTPS origin, crawlable pages and production events.         |

Use `src/config/deployment.ts` and `cloudflare.config.ts` as the source of truth. The product name is gitdiff.zip. Keep the existing Worker identifiers. Before production, confirm the origin, routing and [phone results](video.md#phone-release-checks). The production build uses the `SITE_URL` hostname as its [Worker custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). It disables `workers.dev` for production. Staging uses only its `workers.dev` address.

| Setting                                         | Owner and purpose                                                                                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DEPLOY_TARGET`                                 | Release operator or workflow input. Choose staging or production explicitly.                                                                           |
| `SITE_URL`                                      | Release operator or environment variable in GitHub Actions. Use the exact HTTPS origin.                                                                |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Protected deployment environment for CI. Use the intended account and minimum Worker release permissions. Local users can use their authenticated CLI. |
| `POSTHOG_PROJECT_TOKEN`                         | Worker secret from the release environment. Local deployment can read the linked project through Hog.                                                  |
| `OPENROUTER_API_KEY`                            | Protected Worker secret for the director. Supply it to the deployment command only.                                                                    |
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

`.github/workflows/ci.yml` checks pull requests and main. The manual release workflow verifies the local build first. It builds again for the selected environment, reads the previous version and publishes the reviewed output. A failed smoke test requests restoration when a previous 100% version exists.

The release smoke test uses the real public calendar and an intercepted director decision to avoid paid CI calls. Verify a live decision separately in an authorized environment.

Before using hosted Actions, configure environment protection, variables and secrets for each target. Inspect deployment state after any failure. CI cannot prove device sharing or search visibility.
