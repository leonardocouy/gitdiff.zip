#!/usr/bin/env bash
set -euo pipefail

export sandbox
sandbox=$(mktemp -d)
trap 'rm -rf "$sandbox"' EXIT
export DEPLOY_TARGET=production CLOUDFLARE_ACCOUNT_ID=fixture CLOUDFLARE_API_TOKEN=fixture
export GITHUB_OUTPUT="$sandbox/output" GITHUB_STEP_SUMMARY="$sandbox/summary"
export GITHUB_REPOSITORY=fixture/repo GITHUB_SHA=verified
export PREVIOUS=old VERSION=candidate

gh() {
  cat "$sandbox/main"
}

bun() {
  if [[ "$1" == scripts/target.ts ]]; then
    echo demo
    return
  fi
  [[ "$*" == 'run deploy --version-only --publish' ]] || return 1
  echo '{"type":"version-upload","worker_name":"demo","version_id":"candidate"}' > "$WRANGLER_OUTPUT_FILE_PATH"
  case "$SCENARIO" in
    newer-commit) echo newer > "$sandbox/main" ;;
    competing-release) echo newer > "$sandbox/live" ;;
    failed-upload) return 1 ;;
  esac
}

bunx() {
  case "$*" in
    'cf workers deployments list --worker demo')
      jq -cn --arg id "$(cat "$sandbox/live")" --arg SCENARIO "$SCENARIO" '{
        deployments:[{versions:[{version_id:$id, percentage:(if $SCENARIO=="split" then 50 else 100 end)}]}]
      }' ;;
    'cf workers versions get candidate --worker demo')
      jq -cn --arg SCENARIO "$SCENARIO" '{
        bindings: ((if $SCENARIO=="missing-secret" then [] else
          ["POSTHOG_PROJECT_TOKEN","OPENROUTER_API_KEY"] | map({name:.,type:"secret_text"}) end) +
          (if $SCENARIO=="missing-database" then [] else [{type:"d1",name:"RECAPS"}] end))
      }' ;;
    'cf workers deployments create --worker demo --body '*)
      jq -er '.versions[0] | select(.percentage==100) | .version_id' <<< "$8" > "$sandbox/live" ;;
    *) return 1 ;;
  esac
}
export -f gh bun bunx

release() {
  SCENARIO=$1 bash .github/scripts/release.sh "$2"
}

reject() {
  if release "$@" > "$sandbox/rejected" 2>&1; then
    echo "Expected $* to fail." >&2
    exit 1
  fi
}

echo verified > "$sandbox/main"
echo old > "$sandbox/live"
for failure in split missing-secret missing-database failed-upload; do
  reject "$failure" publish
  [[ "$(cat "$sandbox/live")" == old ]]
done
release newer-commit publish
[[ "$(cat "$sandbox/live")" == old && ! -s "$GITHUB_OUTPUT" ]]

echo verified > "$sandbox/main"
release normal publish
[[ "$(cat "$sandbox/live")" == candidate ]]
[[ "$(cat "$GITHUB_OUTPUT")" == $'previous=old\nversion=candidate' ]]
release normal rollback
[[ "$(cat "$sandbox/live")" == old ]]
reject competing-release publish
reject normal rollback
[[ "$(cat "$sandbox/live")" == newer ]]
