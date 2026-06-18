# Agent Loop

**Act 4 · Awakening**

You've given the model tools. Now teach it to *think*. An agent loop implements
ReAct: **Reason** (what should I do?), **Act** (call a tool), **Observe** (what
happened?), repeat until the goal is reached.

## Your task

Implement `solve(problem: string): Promise<string>` that runs a ReAct loop:

1. Ask the model to reason about the problem
2. Extract the tool/action it wants to take
3. Simulate the action and get a result
4. Feed the result back and ask the model to reason again
5. Repeat until the model says "done" or 5 iterations max

Available actions: `search`, `calculate`, `think`.

## Why this matters

This is the foundation of agentic AI. Instead of one-shot answers, the agent
iterates: reason → act → observe → reason again. This loop solves harder problems.
