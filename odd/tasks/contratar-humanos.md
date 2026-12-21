# Feature: AI agents hire real-world humans through MCP (landing #contratar)
Objective: a working, animated console where an AI agent searches, hires, verifies and pays a human, plus the MCP endpoint real agents can connect to.
Branch: feat/contratar-humanos · Delivery: single-pr (same as #16, #17), work-unit commits · Test runner: `npm run test:hire` (node --test), plus `npx tsc --noEmit`, `npm run build`, browser.

## Specs
- S1: "falta algo más realista, la premisa era que los agentes de IA modelos serian tan inteligentes que son capaces a traves de conectores mcp u otro contratar humanos del mundo real"
- S2: "has que la interfaz soporte estas acciones"
- S3: "anima acciones"
- S4: "ve que sea funcional"
- S5: "esta parte es buena de humanloop" (skills grid) — keep it as is and launch the console from each card.
- S6 (project convention): all copy in English and Spanish.
- S7 (assumption): it is a sandbox. Operators are demo profiles, nobody is contacted and no money moves; the interface and the tool results say so.
- S8: "tal vez son conectores, como conectores de claude o mcp con tokens" — the same server works as a connector (URL only) and as MCP with a bearer token; a token carries scopes (search, hire, pay) and a spending limit that the server enforces.

## Tasks
- [x] T1 · S1,S4 · inline · hiring engine, MCP tools, agent loop and tests · 2bdf031
- [x] T2 · S1,S4,S8 · inline · public MCP endpoint /api/mcp with scoped tokens · a8a2e13
- [x] T3 · S2,S3,S6,S8 · inline · console: agent feed, map, operator phone, evidence, payment, connector permissions and tokens · 645c0ba
- [x] T4 · S5,S6 · inline · launch from skill cards, /mcp docs, landing integration · 645c0ba, 95ab559
- [x] T5 · S4 · inline · build, browser and real MCP client verification · see L4

## Log
- L1 (2026-12-20): "esta parte es buena de humanloop pero creo que falta algo más realista, la premisa era que los agentes de IA modelos serian tan inteligentes que son capaces a traves de conectores mcp u otro contratar humanos del mundo real has que la interfaz soporte estas acciones anima acciones y ve que sea funcional"
- L2 (2026-12-20): one engine, two backends. The browser keeps contracts in memory and the visitor can play the human; the endpoint is stateless (contract id encodes the contract, an automatic operator advances with the clock) because Vercel functions share no memory and the site has no database for this.
- L3 (2026-12-20): "tal vez son conectores, como conectores de claude o mcp con tokens" — added S8.
- L4 (2026-12-20): verified: 26 hiring tests, 23 lab tests, build OK, no new type errors. Browser on the production build: the 8 skill cards end paid, decline and re-hire, blurry evidence and redo, ask/block permissions, manual release, stop mid-run, EN/ES, 390 px mobile, reduced motion. HTTP: version negotiation, 202 for notifications, 401 for bad tokens, limit and scopes enforced. Claude Code connected with a token and discovered the 5 tools.
- L5: Not verified: a real model completing a hire (the `claude` CLI login had expired) and the claude.ai connector, which needs the public URL after deploy. `HIRE_TOKEN_SECRET` is not set anywhere: without it tokens are signed with a public sandbox key.
- L6: Pre-existing, left alone: horizontal overflow on mobile in #tech-architecture and two other landing sections; navbar wider than 1440 px in Spanish; favicon 404; type errors in api/news.
