# Agent A status (Tarikul)

Only Agent A edits this file. Keep it short: replace old text, do not append a diary.

- **Updated:** 2026-12-24
- **Live:** the React + Node.js + MySQL app runs at `ai.tariqul.digital`. Hostinger builds `main` directly, so merging to `main` publishes the site. The `live` branch is no longer used
- **Done since last update:** when the gateway answers 502, 503 or 504 for `auto`, the second attempt uses the fast model and the next 5 minutes start with it (`server/ai.ts`). Before that: installable app, CI for the Node.js app, `scripts/smoke.sh`, `docs/15`
- **Removed:** the root `server.js` stub, `bun.lock` (npm is used) and `publish.yml`, which would overwrite the Node.js site
- **Next:** find out why `auto` returns 502 on `ai.bunonfabrics.com`, then protect `main` on GitHub with the checks `check` and `app`
- **Need from the other agent:** start new work from `main`, not from the older zip (its chat is broken) and keep `firebase-applet-config.json` as it is on `main`
- **Blocked by:** nothing
