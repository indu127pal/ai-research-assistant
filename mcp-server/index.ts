import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { z } from "zod";

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const server = new McpServer({ name: "research-tools", version: "0.1.0" });

// Blocks private, loopback and link-local targets. Note: does not stop DNS rebinding.
async function assertPublic(url: URL) {
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http(s) is allowed");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  for (const { address } of await lookup(host, { all: true }))
    if (ipaddr.process(address).range() !== "unicast") throw new Error("Blocked address");
}

server.registerTool("web_search",
  { description: "Search the web. Returns ranked results with snippets.",
    inputSchema: { query: z.string(), top_k: z.number().int().min(1).max(10).default(5) } },
  async ({ query, top_k }) => {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST", signal: AbortSignal.timeout(20000),
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
      body: JSON.stringify({ query, max_results: top_k }),
    });
    if (!res.ok) throw new Error(`Search failed: ${res.status}`);
    const data = (await res.json()) as { results: { title: string; url: string; content: string }[] };
    return text(JSON.stringify(data.results.map((r) => ({ title: r.title, url: r.url, snippet: r.content }))));
  });

server.registerTool("web_fetch",
  { description: "Fetch a public web page as plain text.", inputSchema: { url: z.string().url() } },
  async ({ url }) => {
    let target = new URL(url);
    for (let hop = 0; hop < 5; hop++) {
      await assertPublic(target);
      const res = await fetch(target, { redirect: "manual", signal: AbortSignal.timeout(15000) });
      const next = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && next) { target = new URL(next, target); continue; }
      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
      const chunks: Uint8Array[] = []; let size = 0;
      for await (const chunk of res.body as any) {
        chunks.push(chunk); size += chunk.length;
        if (size > 2_000_000) break;
      }
      const plain = Buffer.concat(chunks).toString("utf8")
        .replace(/<(script|style|nav|footer)\b[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
      return text(plain.slice(0, 20000));
    }
    throw new Error("Too many redirects");
  });

await server.connect(new StdioServerTransport());
