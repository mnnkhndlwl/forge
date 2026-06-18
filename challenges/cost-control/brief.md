# Cost Control

**Act 5 · Prod War (continued)**

LLM calls are expensive. Your agents must be frugal. Implement cost-aware logic:
shorter prompts, cheaper models for simple tasks, caching, batching.

## Your task

Implement `optimizeCall(prompt: string, budget: number): Promise<string>` that:

1. Estimates the prompt's token cost
2. Chooses a cheap model if the prompt is short
3. Truncates or simplifies the prompt if it exceeds budget
4. Returns the optimized result

This is where you learn to ship cheap agents.
