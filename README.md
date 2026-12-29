# Multi-Agent Research Assistant

> A portfolio-grade AI product: an orchestrator agent coordinates specialized sub-agents
> (web search, code execution, fact-check, writer) over a **custom MCP server** to produce
> **cited research reports** with a **live agent-activity trace**.

**Target role:** Applied / Product AI Engineer
**Why this project:** it leans on full-stack strengths (streaming UI, real backend) while
proving the AI-specific skills hiring managers screen for — agent orchestration, MCP
authoring, RAG with citations, evals, and cost/latency observability.

---

## 1. What it does (the demo)

1. User types a research question: *"Compare the pricing and rate limits of the top 3 LLM providers."*
2. The **Orchestrator** decomposes it into subtasks and dispatches sub-agents.
3. Sub-agents call MCP tools (search, fetch, code-exec) and stream their progress.
4. A **Fact-Checker** verifies each claim against its source before it's included.
5. The **Writer** produces a markdown report with inline citations `[1][2]`.
6. The UI shows a **live trace**: which agent is doing what, tokens spent, latency, and cost.

The "wow" moments for an interviewer: the live multi-agent trace, verifiable citations,
and a visible cost/latency budget. That trio puts you ahead of ~90% of portfolios.

---

## 2. Architecture

```
┌──────────────┐     SSE / WebSocket      ┌───────────────────────────┐
│  Next.js UI  │ ◄──────stream──────────► │   Orchestrator (backend)  │
│  - chat      │                          │   - task decomposition    │
│  - live trace│                          │   - agent scheduling      │
│  - cost meter│                          │   - result synthesis      │
└──────────────┘                          └────────────┬──────────────┘
                                                        │ spawns
                        ┌───────────────────────────────┼───────────────────────────┐
                        ▼                                ▼                           ▼
                 ┌─────────────┐                 ┌─────────────┐             ┌─────────────┐
                 │ Search Agent│                 │  Code Agent │             │ FactCheck   │
                 └──────┬──────┘                 └──────┬──────┘             └──────┬──────┘
                        │  all tool calls go through MCP (stdio or HTTP)            │
                        └───────────────────────────────┬──────────────────────────┘
                                                         ▼
                                          ┌────────────────────────────┐
                                          │      CUSTOM MCP SERVER      │
                                          │  tools: web.search,        │
                                          │  web.fetch, code.run,      │
                                          │  memory.save, memory.query │
                                          │  resources: report drafts  │
                                          └──────────┬─────────────────┘
                                                     ▼
                                   External: Search API, sandbox, vector DB
```

**Key design choices to talk about in interviews:**
- The MCP server is the *only* way agents touch the outside world → clean security boundary,
  auditable tool calls, and it's reusable by any MCP client (Claude Desktop, Cursor, etc.).
- Orchestrator ↔ sub-agent is a supervisor pattern; sub-agents are stateless workers.
- Everything streams; nothing blocks the UI.

---

## 3. The custom MCP server (the artifact interviewers will open)

Ship this as a **separately installable package** with its own README. Suggested tools:

| Tool | Input | Output | Notes |
|------|-------|--------|-------|
| `web.search` | `{ query, top_k }` | `[{title, url, snippet}]` | Wraps Brave/Tavily/SerpAPI |
| `web.fetch` | `{ url }` | `{ text, title, fetched_at }` | Strips boilerplate; rate-limited |
| `code.run` | `{ language, source }` | `{ stdout, stderr, exit_code }` | **Sandboxed** (Docker/Firecracker) |
| `memory.save` | `{ key, content, tags }` | `{ id }` | Persists findings to vector DB |
| `memory.query` | `{ query, top_k }` | `[{content, score, source}]` | Hybrid semantic + keyword search |

Also expose MCP **resources** (the in-progress report draft) and **prompts** (reusable
"summarize with citations" template) so you demonstrate all three MCP primitives, not just tools.

Example tool definition (TypeScript, `@modelcontextprotocol/sdk`):

```ts
server.tool(
  "web.search",
  "Search the web and return ranked results with snippets.",
  { query: z.string(), top_k: z.number().min(1).max(10).default(5) },
  async ({ query, top_k }) => {
    const results = await searchProvider.search(query, top_k);
    return { content: [{ type: "text", text: JSON.stringify(results) }] };
  }
);
```

**Security notes to highlight:** `code.run` runs in a sandbox with no network + CPU/mem/time
limits; `web.fetch` enforces an allowlist/denylist and size caps; every tool call is logged
with a trace ID.

---

## 4. Tech stack (Applied / Product flavor)

- **Frontend:** Next.js (App Router) + React, Tailwind, streaming via Server-Sent Events.
- **Backend:** Node/TypeScript (or Python FastAPI) orchestrator.
- **LLM:** Anthropic SDK — default to **Claude Opus 4.8** for the orchestrator, **Sonnet 5**
  for high-volume sub-agents (cost/latency tradeoff — a great thing to discuss).
- **MCP:** official MCP SDK (TS or Python).
- **Vector DB:** pgvector (Postgres) or Qdrant.
- **Sandbox:** Docker or a hosted sandbox (E2B) for `code.run`.
- **Observability:** OpenTelemetry traces + a simple token/cost ledger surfaced in the UI.
- **Deploy:** Vercel (frontend) + Fly.io/Render (backend + MCP server). Make it clickable-live.

---

## 5. Build roadmap (phased — ship each phase demoable)

- **Phase 0 — Skeleton (1–2 days):** Next.js chat UI + backend echo route with SSE streaming.
- **Phase 1 — MCP server v1 (2–3 days):** `web.search` + `web.fetch`, tested with MCP Inspector
  and Claude Desktop. This alone is a shippable mini-project.
- **Phase 2 — Single agent (2 days):** one agent that uses the MCP tools to answer with citations.
- **Phase 3 — Orchestration (3–4 days):** orchestrator + sub-agents, live trace in the UI.
- **Phase 4 — Fact-check + memory (2–3 days):** citation verification + vector memory.
- **Phase 5 — Observability (1–2 days):** cost/latency meter, trace view, error handling.
- **Phase 6 — Evals (2 days):** a small eval set scoring citation accuracy + answer quality.
- **Phase 7 — Polish (1–2 days):** README, architecture diagram, 30s demo GIF, live deploy.

Total ≈ 2–3 focused weeks. Each phase is independently demoable, so you can start showing it early.

---

## 6. What to pair it with

One hero project + one smaller project shows range. Pair this with a **DevOps Copilot** or
**PR Reviewer** MCP (smaller scope) to demonstrate you can author MCP servers for a *different*
domain — proving the skill generalizes.

---

## 7. Resume / portfolio framing

Bullet examples (quantify once you have numbers):

- "Built a multi-agent research system (orchestrator + 4 specialized agents) over a custom
  **MCP server**, with citation verification reducing hallucinated claims by X%."
- "Designed a reusable MCP server (5 tools, sandboxed code execution) consumable by any MCP
  client; published as an npm package."
- "Implemented streaming multi-agent UI with live token/cost/latency observability;
  reduced average query cost X% by routing sub-agents to Sonnet vs. Opus."

Portfolio page must include: architecture diagram, 30-second demo GIF, live link, and a link
to the standalone MCP-server repo.

---

## 8. Next steps

- [ ] `git init` and scaffold the monorepo (`/web`, `/orchestrator`, `/mcp-server`)
- [ ] Pick a search provider (Tavily is easiest to start)
- [ ] Build Phase 0 + Phase 1
```
