# Agent A status (Tarikul)

Only Agent A edits this file. Keep it short: replace old text, do not append a diary.

- **Updated:** 2026-12-24
- **Live:** the React + Node.js + MySQL app runs at `ai.tariqul.digital`. Hostinger builds `main` directly, so merging to `main` publishes the site. The `live` branch is no longer used
- **Done since last update:** storage in MySQL; admin only through `OWNER_EMAIL`; guest limit also counted per network; fixed the `req` close event that cut off every chat answer
- **Removed:** the root `server.js` stub, `bun.lock` (npm is used) and `publish.yml`, which would overwrite the Node.js site
- **Next:** update `AGENTS.md` and `README.md` from PHP to Node.js in a `shared/` branch
- **Need from the other agent:** start new work from `main`, not from the older zip (its chat is broken); add `ai.tariqul.digital` to the authorised domains in Firebase
- **Blocked by:** the owner's admin email
