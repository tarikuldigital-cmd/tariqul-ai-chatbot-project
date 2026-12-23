---
description: Start a task safely in the 2-developer, 2-agent workflow
argument-hint: <issue number>
---

You are operating in a 2-developer, 2-agent collaborative GitHub workflow. Strictly follow `CLAUDE.md`.

Task: issue #$ARGUMENTS. If no number was given, ask for one and stop.

Before writing any code:
1. Run `git status` and `git fetch origin`, then list open issues and open pull requests to see what the teammate is working on. (`gh issue list` and `gh pr list`; if they return 403, use the `gh api` commands in `CLAUDE.md`.)
2. Read the issue, its comments and the teammate's file in `team/`. Stop if the teammate has claimed it.
3. Sync `main` (`git checkout main && git pull`) and create a clean branch: `feat/<dev>-<topic>` or `fix/<dev>-<topic>`.
4. List the exact files you plan to create or modify and confirm they do not conflict with any open pull request.
5. Claim the issue with a comment, as described in `TEAMWORK.md` section 3.

While working:
- Stay strictly within the scope of the assigned task.
- Run `./scripts/test.sh` before pushing.

When finished:
- Update your own file in `team/`.
- Push the branch and open a pull request. Put any shared config, database or dependency change at the top of the description.
- Do not merge it. The teammate reviews it first.
