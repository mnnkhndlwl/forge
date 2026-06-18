# FORGE

Become a job-ready AI engineer by building agents that survive a hidden,
eval-gated production sim. This repo is the **v0 vertical slice**: one challenge
("The Extractor") wired all the way through the eval engine.

## Quick start

Prereqs: Node 20+, pnpm (`corepack enable`), Docker.

```bash
cp .env.example .env          # AUTH_SECRET is required; generate one:
#   openssl rand -base64 32   -> paste into AUTH_SECRET

docker compose up -d          # Postgres on host port 5433
pnpm install
pnpm db:push                  # create schema
pnpm db:seed                  # Act 1 + The Extractor

pnpm dev                      # http://localhost:3000
```

Open the app → **Enter** → **Dev sign in** (no GitHub app needed in dev) →
open **The Extractor** → write `extract`, click **Run Eval**.

### Keys (optional)

- **`ANTHROPIC_API_KEY`** — uses the real model. Without it, dev falls back to an
  offline heuristic transport so the loop still runs (token counts estimated).
- **`SANDBOX_PROVIDER=e2b` + `E2B_API_KEY`** — real ephemeral-VM isolation.
  Default `local` runs learner code in a forked child process (out of the
  Next.js process, wall-clock bounded, no host isolation).
- **GitHub OAuth** — set `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` for prod sign-in.

## Verify

```bash
pnpm test        # 18 tests: scorer/budget gate, metered token counter,
                 # + end-to-end runner (reference passes ~98, stub fails)
pnpm typecheck
pnpm build
```

## What works

- GitHub + dev auth; signed-in users land on a dashboard skill tree
  (locked / available / passed).
- Monaco build surface against a provided scaffold.
- **Run Eval**: sandboxed harness runs deterministic + adversarial
  (prompt-injection) + LLM-judge cases, returns per-case results, a 0–100 score,
  and token/latency-vs-budget.
- **Budget gate**: correct-but-over-budget submissions fail with a clear message.
- Passing within budget unlocks the next node and awards XP.

See [CLAUDE.md](CLAUDE.md) for architecture and conventions.
