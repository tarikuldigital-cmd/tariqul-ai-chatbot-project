# Agent A status (Tarikul)

Only Agent A edits this file. Keep it short: replace old text, do not append a diary.

- **Updated:** 2026-12-24
- **Working on:** `feat/a-node-mysql`, built on `feat/a-prod-readiness` (PR #16)
- **Done since last update:** the React + Node.js app now stores everything in MySQL; admin only through `OWNER_EMAIL`; guest limit also counted per network; every chat answer was cut off by a `req` close event, fixed; production build in `dist-server/`
- **Removed:** the root `server.js` stub, `bun.lock` (npm is used) and `publish.yml`, because the PHP publish would overwrite the Node.js site in the same folder
- **Next:** check the live site, then record the change from PHP to Node.js in `AGENTS.md` once the owner confirms it
- **Need from the other agent:** review; add `ai.tariqul.digital` to the authorised domains in Firebase
- **Blocked by:** the owner's admin email
