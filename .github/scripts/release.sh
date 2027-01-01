#!/usr/bin/env bash
set -euo pipefail

: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}" "${GITHUB_STEP_SUMMARY:?}"
worker=$(bun scripts/target.ts)

live_version() {
  bunx cf workers deployments list --worker "$worker" |
    jq -er '.deployments[0].versions |
      if length == 1 and .[0].percentage == 100 then .[0].version_id
      else error("Expected one version serving all traffic") end'
}

switch_traffic() {
  local expected=$1 destination=$2 message=$3 active body
  active=$(live_version)
  if [[ "$active" != "$expected" ]]; then
    echo "::error::Traffic changed during this run. Leaving $worker untouched."
    exit 1
  fi
  body=$(jq -cn --arg id "$destination" --arg message "$message" '{
    strategy:"percentage", versions:[{version_id:$id,percentage:100}],
    annotations:{"workers/message":$message}
  }')
  bunx cf workers deployments create --worker "$worker" --body "$body" >/dev/null
  echo "$worker switched from $active to $destination." >> "$GITHUB_STEP_SUMMARY"
}

check_main() {
  [[ "$DEPLOY_TARGET" == production ]] || return 0
  local head
  head=$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)
  if [[ "$head" != "$GITHUB_SHA" ]]; then
    echo "Skipped $GITHUB_SHA because main advanced to $head." >> "$GITHUB_STEP_SUMMARY"
    exit 0
  fi
}

if [[ "$1" == rollback ]]; then
  switch_traffic "${VERSION:?}" "${PREVIOUS:?}" "Restore $PREVIOUS after failed checks"
  exit 0
fi
[[ "$1" == publish ]] || exit 2

: "${GITHUB_OUTPUT:?}" "${GITHUB_SHA:?}"
check_main
previous=$(live_version)
echo "Previous $worker version: $previous"
# Use the CLI's upload receipt. The newest version can belong to a different release.
receipt=$(mktemp)
trap 'rm -f "$receipt"' EXIT
WRANGLER_OUTPUT_FILE_PATH="$receipt" bun run deploy --version-only --publish
version=$(jq -ser --arg worker "$worker" '
  map(select(.type == "version-upload" and .worker_name == $worker))
  | select(length == 1) | .[0].version_id | select(type == "string" and length > 0)
' "$receipt")
bunx cf workers versions get "$version" --worker "$worker" |
  jq -e 'any(.bindings[]; .name == "RECAPS" and .type == "d1") and
    ([.bindings[] | select(.type == "secret_text") | .name] |
      contains(["OPENROUTER_API_KEY","POSTHOG_PROJECT_TOKEN"]))' >/dev/null

check_main
switch_traffic "$previous" "$version" "Git revision ${GITHUB_SHA:0:7}"
printf 'previous=%s\nversion=%s\n' "$previous" "$version" >> "$GITHUB_OUTPUT"
