import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { research } from "./agents.js";

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(await readFile("web/index.html"));
  }
  const q = url.searchParams.get("q")?.slice(0, 1000);
  // Refuse other sites' requests, which would spend your API credits.
  if (url.pathname !== "/research" || !q || req.headers["sec-fetch-site"] === "cross-site") return res.writeHead(404).end();
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  const abort = new AbortController();
  res.on("close", () => abort.abort());
  const emit = (e: object) => res.write(`data: ${JSON.stringify(e)}\n\n`);
  try { await research(q, emit, abort.signal); }
  catch (e) { emit({ type: "error", message: e instanceof Error ? e.message : String(e) }); }
  emit({ type: "done" });
  res.end();
}).listen(3000, "127.0.0.1", () => console.log("http://localhost:3000"));
