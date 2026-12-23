# TEAM COLLABORATION & GIT RULES (2-AGENT WORKFLOW)

These are the owner's rules. Product rules are in `AGENTS.md`, task split and messages in `TEAMWORK.md`. If they disagree about git, this file wins.

@AGENTS.md
@TEAMWORK.md

## 1. Golden rules

- NEVER commit or push directly to `main`.
- ALWAYS run `git fetch origin && git checkout main && git pull` before starting any task.
- ALWAYS create a task-specific branch: `feat/<dev>-<topic>` or `fix/<dev>-<topic>`. `<dev>` is `a` (Tarikul) or `b` (partner), for example `feat/a-daily-limit`. Shared files go in `shared/<dev>-<topic>`.
- ALWAYS check open pull requests and issues before modifying files, to avoid overlapping with the teammate's active work.
- Do not merge your own pull request. The teammate or a human approves it: merging to `main` publishes the live site.

## 2. File and scope isolation

- Only edit files directly required for your assigned GitHub issue.
- Do NOT refactor unrelated modules or change formatting globally.
- Shared files (`contracts/`, `composer.json`, `web/package.json`, `.env.example`, database migrations, core schemas): keep changes minimal, commit fast, and open a small pull request immediately so the other developer can sync.

## 3. Quality and pull requests

- Run `./scripts/test.sh` and any linter before pushing.
- Never commit secrets, `.env` files or API keys.
- Open a pull request with a clear summary of modified files and testing steps. Put shared config, database or dependency changes at the top.

## 4. Ready-made commands

- `/start-task 8`: begin issue 8 safely
- `/review-pr 12`: review the teammate's pull request 12

## 5. When `gh issue`, `gh pr` or `gh pr create` returns 403

Claude's cloud sessions block those commands. Use these instead:

```bash
R=repos/tarikuldigital-cmd/tariqul-ai-chatbot-project
gh api "$R/pulls?state=open" --jq '.[]|"#\(.number) \(.title) [\(.head.ref)]"'
gh api "$R/issues?state=open" --jq '.[]|select(.pull_request|not)|"#\(.number) \(.title)"'
gh api "$R/pulls/12/files" --jq '.[].filename'
gh api "$R/pulls" -f title="..." -f head="feat/a-topic" -f base=main -f body="..."
```
