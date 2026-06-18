# MCP Server

**Act 3 · Hands (continued)**

You've taught the model to use existing tools. Now build your own: create a
Model Context Protocol (MCP) server that exposes custom tools to an LLM.

## Your task

Implement `setupMcpServer(): Promise<{ tools: string[], response: string }>` that:

1. Defines a set of **custom tools** (e.g. file reader, database query, API wrapper)
2. Returns the list of tool names and a confirmation message

This is simplified for learning — a real MCP server would handle tool invocation,
error handling, and the full protocol. Here you're just scaffolding the interface.

## Why this matters

MCP is the standard way to extend LLM capabilities. Instead of hardcoding every tool
the model might need, you build a server that advertises what it can do. The model
decides when to call which tools.

## Hints

- Define tools with names and descriptions
- Return a confirmation that the server is ready
- Think about what tools would be useful for your domain
