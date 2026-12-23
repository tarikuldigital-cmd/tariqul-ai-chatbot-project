import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../server.js";

const app = createApp({ delay: 20 });
let base;
before(async () => { await new Promise((r) => app.listen(0, r)); base = `http://localhost:${app.address().port}`; });
after(() => app.close());

test("home page shows the product name", async () => {
  const res = await fetch(base);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<title>Tariq AI/);
});
test("health check answers", async () => {
  assert.equal((await (await fetch(`${base}/health`)).json()).status, "ok");
});
test("stream arrives in separate parts", async () => {
  let parts = 0;
  for await (const _ of (await fetch(`${base}/stream-test`)).body) parts++;
  assert.ok(parts >= 3, `got ${parts}`);
});
test("repository files and unknown paths are not served", async () => {
  for (const path of ["/AGENTS.md", "/package.json", "/.env", "/nope"]) assert.equal((await fetch(base + path)).status, 404);
});
test("writes are refused", async () => {
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
});
