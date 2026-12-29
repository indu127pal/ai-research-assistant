# Running it
Needs Node 20.6+.
1. `npm install`
2. `cp .env.example .env`, then add your Anthropic and Tavily keys
3. `npm start`, then open http://localhost:3000

## Status against the roadmap
- Done (basic versions): streaming UI, MCP server (`web_search`, `web_fetch`), orchestrator with parallel search agents, quote-checked fact-check, cost/latency meter.
- To do: `code.run` sandbox, memory and vector DB, MCP resources and prompts, Next.js UI, evals, tests, deploy.
