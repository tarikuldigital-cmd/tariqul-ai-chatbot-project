// Starter app. It only proves that hosting, automatic deployment and streaming work.
// Replace it in build step 1 (see AGENTS.md).
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { page } from "./page.js";

const security = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export function createApp({ delay = 500 } = {}) {
  return createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const send = (status, type, body) => {
      res.writeHead(status, { ...security, "Content-Type": type, "Cache-Control": "no-store" });
      res.end(req.method === "HEAD" ? undefined : body);
    };

    if (req.method !== "GET" && req.method !== "HEAD") return send(405, "text/plain; charset=utf-8", "Method not allowed");
    if (pathname === "/") return send(200, "text/html; charset=utf-8", page);
    if (pathname === "/health") return send(200, "application/json", JSON.stringify({ status: "ok", app: "tariq-ai" }));

    // Sends five lines slowly. If they arrive one by one, the host does not buffer streamed answers.
    if (pathname === "/stream-test" && req.method === "GET") {
      res.writeHead(200, {
        ...security,
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      });
      for (let i = 1; i <= 5 && !res.destroyed; i++) {
        res.write(`data: ${i}\n\n`);
        await wait(delay);
      }
      return res.end();
    }

    send(404, "text/plain; charset=utf-8", "Not found");
  });
}

if (!process.env.NODE_TEST_CONTEXT) {
  createApp().listen(process.env.PORT || 3000);
}
