# Multi-Agent

**Act 6 · Frontier**

Complex problems need specialist agents. Implement a coordinator that delegates
tasks to specialized agents (researcher, writer, editor) and synthesizes results.

## Your task

Implement `coordinateAgents(task: string): Promise<string>` that:

1. Breaks the task into subtasks
2. Dispatches each to a specialist agent
3. Gathers results
4. Synthesizes a final output

This is the cutting edge: multi-agent orchestration that scales to hard problems.
