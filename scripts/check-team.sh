#!/usr/bin/env bash
# Stops a pull request that edits the other agent's area. The list mirrors TEAMWORK.md section 2.
# Usage: check-team.sh <branch-name> <base-ref>
set -euo pipefail
branch=$1 base=$2

owner_of() {
  case "$1" in
    llms-full.txt) echo generated ;;
    contracts/*|AGENTS.md|TEAMWORK.md|CLAUDE.md|README.md|llms.txt|.github/pull_request_template.md) echo shared ;;
    web/*|team/agent-b.md|docs/01-*|docs/07-*|docs/08-*|docs/09-*|docs/11-*|docs/12-*|docs/13-*) echo b ;;
    *) echo a ;;
  esac
}

case "$branch" in
  a/docs-bundle*) allowed="generated a"; dev="" ;;
  feat/a-*|fix/a-*|a/*) allowed="a"; dev=a ;;
  feat/b-*|fix/b-*|b/*) allowed="b"; dev=b ;;
  shared/*) allowed="shared"; dev="" ;;
  *) echo "Branch must be feat/<a|b>-<topic>, fix/<a|b>-<topic> or shared/<a|b>-<topic> (got: $branch)"; exit 1 ;;
esac

files=$(git -c core.quotePath=false diff --name-only --no-renames "$base...HEAD")
bad=0
while IFS= read -r f; do
  [ -n "$f" ] || continue
  o=$(owner_of "$f")
  case " $allowed " in
    *" $o "*) ;;
    *) echo "NOT YOUR AREA: $f belongs to '$o'. Open a REQUEST issue, or use a shared/ branch."; bad=1 ;;
  esac
done <<< "$files"

if [ -n "$dev" ]; then
  status="team/agent-$dev.md"
  grep -qxF "$status" <<< "$files" || { echo "MISSING UPDATE: say what you changed in $status"; bad=1; }
fi
[ "$bad" = 0 ] && echo "Team rules OK"
exit "$bad"
