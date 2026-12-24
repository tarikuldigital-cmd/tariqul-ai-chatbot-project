# Agent A status (Tarikul)

Only Agent A edits this file. Keep it short: replace old text, do not append a diary.

- **Updated:** 2026-12-24
- **Live:** the React + Node.js + MySQL app runs at `ai.tariqul.digital`. Hostinger builds `main` directly, so merging to `main` publishes the site. The `live` branch is no longer used
- **Done since last update:** branch `fix/a-production-fixes`: installable app (provisional icon), `server/ai.ts` with one retry after 502/503/504, stricter gateway address check, no message text in logs, `npm test`, CI that tests the Node.js app, `scripts/smoke.sh`, `docs/15`
- **Removed:** the root `server.js` stub, `bun.lock` (npm is used) and `publish.yml`, which would overwrite the Node.js site
- **Next:** merge the `shared/a-node-mysql-docs` pull request, then protect `main` on GitHub with the two checks `check` and `app`
- **Need from the other agent:** start new work from `main`, not from the older zip (its chat is broken) and keep `firebase-applet-config.json` as it is on `main`
- **Blocked by:** nothing
