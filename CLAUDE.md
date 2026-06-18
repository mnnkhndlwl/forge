# FORGE — CLAUDE.md

Gamified platform that turns a full-stack dev into a job-ready AI engineer. The
learner is "hired" into a simulated AI company and advances by building agents
that survive a hidden, eval-gated production sim. **The moat is the eval engine.**

This file is the trimmed working spec. The full product doc lives in the
original build brief.

## What's built (v0 vertical slice)

One challenge — **The Extractor** (Act 1 · First Contact) — wired end-to-end
through the real eval engine:

Brief → Monaco build surface → **Run Eval** → sandboxed harness → score +
budget gate → progress unlock. Passing within budget unlocks the next node and
awards XP. Over budget fails even at a perfect functional score.

## Locked stack (do not re-litigate)

- **Next.js 14 App Router + TypeScript strict** (one deployable).
- **Postgres + Drizzle** (`drizzle-kit` migrations). `docker-compose.yml` runs
  Postgres on host port **5433**.
- **Auth.js (NextAuth v5)**, GitHub OAuth. A dev-login Credentials provider is
  compiled in when `NODE_ENV !== production` so the loop runs without a GitHub app.
- **Monaco** editor (client). **E2B** sandbox for untrusted code (prod), with a
  **local forked-process** sandbox as the dev default.
- **Anthropic API** via a single metered client. Models centralized in
  `lib/llm/models.ts` (`claude-haiku-4-5` practice, `claude-sonnet-4-6` judge).
- **Tailwind**, flat dev-tool aesthetic, dark mode. **pnpm**. **zod** at every boundary.

## Architecture — the core loop

1. Learner writes `extract()` in Monaco against the scaffold.
2. `POST /api/attempts` → `createAndRunAttempt` → `runChallenge` (`lib/eval/runner.ts`).
3. Runner loads the challenge, builds a `MeteredLLM`, gets a `Sandbox`, and runs
   the hidden harness (`challenges/<id>/eval.ts`) inside it.
4. Harness runs deterministic + adversarial + judge cases, returns a
   zod-validated `ChallengeResult`.
5. Runner overwrites `tokensUsed` from the meter (the chokepoint) and grades via
   `lib/eval/scorer.ts`: `passed = score>=passBar && tokens<=budget && latency<=budget`.
6. On pass: node marked passed, dependents unlocked, XP awarded.

**Critical rule:** learner code calls the LLM ONLY through the injected metered
`forge.llm`. The API key never enters the sandbox — `forge.llm` round-trips to
the trusted parent (IPC for local, stdin/stdout for E2B) which owns the key and
counts tokens. Learner code NEVER runs in the Next.js process.

## Layout

```
app/                 challenge/[id], dashboard, signin, api/attempts
lib/db/              schema.ts (exact v0 model), client.ts, seed.ts
lib/auth/            Auth.js config + currentUser helpers
lib/llm/             models.ts, client.ts (MeteredLLM), dev-transport.ts
lib/sandbox/         Sandbox interface, local.ts (+worker.cjs), e2b.ts, bundle.ts
lib/eval/            types.ts, scorer.ts, runner.ts  (+ *.test.ts)
lib/challenges/      loader.ts (zod), ids.ts
lib/progress.ts      skill-tree bootstrap + unlock logic
challenges/structured-extractor/   challenge.json, brief.md, scaffold/, eval.ts, reference/
components/          ChallengeWorkspace, Editor, Brief, ResultPanel, SkillTree
```

## Conventions

- `strict` TS, no `any` at boundaries — zod-parse all external data.
- Hidden harness + reference solution are SERVER-ONLY. Client gets `brief` +
  `scaffold` only (`lib/challenges/loader.ts` enforces this).
- Round displayed numbers; show budget overages explicitly.
- The scorer (budget gate) and the metered token counter are unit-tested —
  keep them that way.
- `// DECISION:` comments mark choices not covered by the spec.

## Dev commands

```
docker compose up -d        # Postgres on :5433
pnpm db:push && pnpm db:seed
pnpm dev                    # http://localhost:3000  (dev login works keyless)
pnpm test                   # scorer + metered-client unit tests + runner e2e
pnpm typecheck
```

Set `ANTHROPIC_API_KEY` for the real model; without it (dev) an offline
heuristic transport stands in. Set `SANDBOX_PROVIDER=e2b` + `E2B_API_KEY` for
real isolation; default is the local forked sandbox.

## Out of scope for v0

Acts 2–6 content, Arena/leaderboard, multi-agent, the Claw agent, narrative sim,
verified employer profile, "explain it back" gate, AI tutor, payments, deploy
infra. Extension points (Sandbox interface, node/act/challenge tables, enums)
are in place; no feature code for these yet.
