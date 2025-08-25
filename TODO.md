# TODO
Frontend TODO 

 [] - Bootstrap Next.js + Tailwind + RTK + Radix

 [] - Implement <prompt-editor> (Lit) + events

 [] - Implement <model-response-card> (Lit) + streaming props

 [] - Route handler /api/stream (SSE) + client consumer

 [] - Bar chart for tokens per model; line chart for latency

 [] - Model switcher (OpenAI/Cohere/HF) + params (temperature, maxTokens, seed)

 [] - Save Snapshot (POST) + History list (GET)

 [] - A11y audit (keyboard only flows, screen reader of stream)

 [] - Lighthouse & Web Vitals check (TTFB, LCP, CLS, INP)



Backend TODO 

 [] - Nest scaffold + Config/Logger/Validation

 [] - Prisma schema: Users, Workspaces, Messages, Runs (latency/tokens/cost)

 [] - Redis rate-limit guard + IP/user-based buckets

 [] - AI Orchestrator (parallel fan-out, unified chunk format)

 [] - SSE/WS Gateway (backpressure-aware, heartbeat)

 [] - History CRUD + snapshot storage

 [] - Metrics aggregator (per model: p50/p95 latency, tokens, cost)

 [] - Auth guard + RBAC + CORS/Helmet

 [] - Unit tests (Jest) for services; e2e for chat stream


 AI TODO (MVP)

 [] -Implement provider adapters (OpenAI, Cohere, HF) with retry/backoff

 [] -Standardize chunk schema + orchestrator pipeline

 [] -Token/cost calculators per provider

 [] -Sentiment/emotion post-process (HF) and chart binding

 [] -UI toggles for params (temp/top_p/seed/maxTokens)

 [] -Explain panel (model params, latency, tokens, cost)

 [] -Optional Web Worker with Transformers.js tiny model demo