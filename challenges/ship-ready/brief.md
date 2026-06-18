# Ship Ready

**Act 6 · Frontier (final)**

Your agents work. Now ship them. Add observability (logging), monitoring (metrics),
and error handling so you can run them reliably in production.

## Your task

Implement `instrumentAgent(agent: Function): Function` that:

1. Wraps an agent function with logging
2. Tracks metrics (latency, tokens, errors)
3. Returns the instrumented agent

This is the final step: taking a research agent and making it production-ready.
