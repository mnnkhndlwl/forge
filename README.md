# FORGE

Become a job-ready AI engineer by building agents that survive a hidden,
eval-gated production sim. The learner climbs from junior to staff engineer by
completing a 6-act curriculum, with each act teaching core AI concepts through
hands-on building.

**v0 shape**: all 6 acts visible on the skill tree with proper gating; Act 1
fully wired end-to-end (The Extractor challenge, guided scaffold, real eval).
Acts 2–6 are scaffolded (brief + stub scaffold + eval harness) and ready for
future content.

## Quick start

Prereqs: Node 20+, pnpm (`corepack enable`), Docker.

```bash
cp .env.example .env          # AUTH_SECRET is required; generate one:
#   openssl rand -base64 32   -> paste into AUTH_SECRET

docker compose up -d          # Postgres on host port 5433
pnpm install
pnpm db:push                  # create schema
pnpm db:seed                  # all 6 acts + 12 challenges

pnpm dev                      # http://localhost:3000
```

Open the app → **Enter** → **Dev sign in** (no GitHub app needed in dev) →
see the full **6-act skill tree** → click **The Extractor** (Act 1) → write
`extract()` following the **guided steps**, click **Run Eval**.

## The 6 acts

| Act | Title | Focus | Challenges |
|-----|-------|-------|-----------|
| 1 | **First Contact** | LLM mental model, structured outputs | The Extractor (✓ full), JSON Mode |
| 2 | **The Index** | Embeddings, vector DBs, RAG | Embedding Basics, RAG Builder |
| 3 | **Hands** | Tool use, MCP servers | Tool Use, MCP Server |
| 4 | **Awakening** | Agent loops, ReAct, Claw core | Agent Loop, Claw Core |
| 5 | **Prod War** | Evals, observability, cost control | Eval Gate, Cost Control |
| 6 | **Frontier** | Multi-agent, fine-tune vs RAG | Multi-Agent, Ship Ready |

✓ = fully wired (brief, guided scaffold, real eval harness with unit tests)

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

## What works now

- Full 6-act skill tree with gating: each act's first challenge is available;
  the second unlocks after passing the first.
- **Act 1 fully wired**: The Extractor challenge with guided step-by-step scaffold,
  real eval harness (7 test cases: deterministic + adversarial + judge), and working
  eval feedback (per-case pass/fail, score, budget usage).
- Monaco build surface with syntax highlighting.
- **Run Eval**: sandboxed execution (forked process or E2B), real token metering,
  budget gating (correct-but-over-budget fails with a clear message).
- Progress tracking: passing a challenge unlocks the next node and awards XP.
- **Teach by doing**: Act 1's scaffold is half-built with marked gaps (`← YOU:`) and
  worked examples, so beginners learn by filling the gaps and watching their score climb.

## What's stubbed (ready for future content)

Acts 2–6 each have:
- A `brief.md` with the learning goal
- A `scaffold/solution.ts` stub (returns null; ready to be filled)
- An `eval.ts` harness with 3 basic test cases (not yet interesting)

When you're ready to flesh out an act, drop in real test cases and a meaningful
challenge, and learners can immediately see feedback.

See [CLAUDE.md](CLAUDE.md) for architecture and conventions.
