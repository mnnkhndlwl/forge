# MCP Server

**Act 3 · Hands (continued)**

You've taught the model to use existing tools. Now build your own: create a Model Context Protocol (MCP) server that exposes custom tools to an LLM.

## The Problem: Rigid Tool Integration

In the previous challenge, tools were hardcoded. But in the real world:
- You have dozens (or hundreds) of tools across your organization
- Different clients need different tool sets
- Tools change frequently; you can't redeploy the model each time
- Teams want to build custom tools without touching the core LLM integration

**Solution:** A standards-based protocol (MCP) that lets you advertise and manage tools dynamically.

## What is MCP (Model Context Protocol)?

MCP is an open standard (developed by Anthropic) for connecting LLMs to external tools and data sources. Think of it as a "plugin system" for LLMs:

1. **Tool Server** (you) advertises what tools are available
2. **Tool Client** (the LLM or host application) discovers and calls those tools
3. **Protocol** ensures they can communicate in a standard way

### Key Concepts

**Tool Definition:**
```json
{
  "name": "get_file_contents",
  "description": "Read contents of a file",
  "inputSchema": {
    "type": "object",
    "properties": {
      "filepath": {
        "type": "string",
        "description": "Path to the file"
      }
    },
    "required": ["filepath"]
  }
}
```

**Tool Invocation:**
```json
{
  "name": "get_file_contents",
  "arguments": {
    "filepath": "/docs/README.md"
  }
}
```

**Protocol Flow:**
```
LLM: "What tools do you have?"
MCP Server: "I have these tools: [list]"
LLM: "I want to call this tool with these arguments"
MCP Server: "OK, executed it, here's the result"
LLM: "Thanks, now I can answer the user's question"
```

## Why MCP Matters

### Standardization
Before MCP, every LLM provider had their own tool format. OpenAI has one format, Anthropic another, custom frameworks a third. MCP provides a single standard.

### Interoperability
You write an MCP server once. It works with:
- Claude directly
- LangChain
- Custom LLM frameworks
- Any future tool that adopts MCP

### Composability
Combine multiple servers:
```
LLM → MCP Multiplexer
  → Database Server
  → File System Server
  → API Gateway Server
```

### Security
MCP enforces a request-response model:
- LLM never directly accesses tools
- Server validates every request
- You control exactly what LLM can do

## Your Task

Implement `setupMcpServer(): Promise<{ tools: string[], response: string }>` that:

1. **Defines a set of custom tools** representing useful capabilities
2. **Returns the tool names** (list of strings)
3. **Returns a confirmation message** (e.g., "Server ready with 5 tools")

This is a simplified learning version. A production MCP server would handle:
- Tool invocation and execution
- Error handling
- Streaming responses
- Resource management
- Authentication/authorization

## Tool Design: Think of Your Domain

What tools would be useful for your domain? Examples:

### E-commerce Company Tools
- `search_products(query, min_price, max_price)`
- `get_product_details(product_id)`
- `check_inventory(product_id)`
- `place_order(product_id, quantity)`
- `get_order_status(order_id)`

### Internal HR/Admin Tools
- `search_employee(name)`
- `get_team_members(team_id)`
- `check_vacation_balance(employee_id)`
- `request_time_off(dates, reason)`

### Data Analysis Tools
- `query_database(sql)` — restricted to read-only
- `get_csv(filepath)`
- `plot_data(data, chart_type)`
- `run_statistical_test(data, test_type)`

### Document/Knowledge Tools
- `search_documents(query)`
- `read_document(doc_id)`
- `list_recent_documents()`
- `get_document_metadata(doc_id)`

## Implementation Guide

### Step 1: Define Your Tool Schema

```ts
interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, {
      type: string;
      description: string;
    }>;
    required: string[];
  };
}

const TOOLS: MCPTool[] = [
  {
    name: "get_customer_info",
    description: "Retrieve customer details by ID",
    inputSchema: {
      type: "object",
      properties: {
        customer_id: {
          type: "string",
          description: "The customer's unique ID"
        }
      },
      required: ["customer_id"]
    }
  },
  {
    name: "list_orders",
    description: "List all orders for a customer",
    inputSchema: {
      type: "object",
      properties: {
        customer_id: {
          type: "string",
          description: "The customer's unique ID"
        },
        limit: {
          type: "number",
          description: "Max number of orders to return (default 10)"
        }
      },
      required: ["customer_id"]
    }
  },
  {
    name: "search_catalog",
    description: "Search products by keyword or category",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search term or category"
        },
        category: {
          type: "string",
          description: "Filter by category"
        }
      },
      required: ["query"]
    }
  },
  // More tools...
];
```

### Step 2: Create the Server

```ts
class MCPServer {
  private tools: MCPTool[];

  constructor(tools: MCPTool[]) {
    this.tools = tools;
  }

  // Return available tools
  listTools(): MCPTool[] {
    return this.tools;
  }

  // Get details about a specific tool
  getTool(name: string): MCPTool | undefined {
    return this.tools.find(t => t.name === name);
  }

  // In a real implementation, this would execute the tool
  async executeTool(name: string, args: Record<string, any>): Promise<any> {
    // Validate tool exists
    const tool = this.getTool(name);
    if (!tool) throw new Error(`Tool not found: ${name}`);

    // Validate arguments against schema
    for (const required of tool.inputSchema.required) {
      if (!(required in args)) {
        throw new Error(`Missing required argument: ${required}`);
      }
    }

    // In this challenge, we don't execute tools yet
    // In production, you'd dispatch to actual implementations
    return { success: true, message: `${name} executed` };
  }
}
```

### Step 3: Setup and Return

```ts
export async function setupMcpServer(): Promise<{
  tools: string[];
  response: string;
}> {
  const server = new MCPServer(TOOLS);
  
  const toolNames = server.listTools().map(t => t.name);
  
  return {
    tools: toolNames,
    response: `MCP Server ready with ${toolNames.length} tools: ${
      toolNames.join(", ")
    }`
  };
}
```

## Tool Design Best Practices

### 1. Name Clearly
✓ `get_customer_info`
✗ `get_info`
✗ `func1`

### 2. Describe Thoroughly
```ts
{
  name: "search_products",
  description: "Search for products by keyword, category, or price range. Returns up to 20 results ordered by relevance.",
  // ... more fields
}
```

### 3. Use Consistent Parameter Types
```ts
// Good: clear types
{
  "customer_id": { "type": "string" },
  "limit": { "type": "number" },
  "active": { "type": "boolean" }
}

// Bad: vague
{
  "data": { "type": "string" } // What's in data?
}
```

### 4. Minimize Tool Count
- Start with 5-10 core tools
- Too many tools confuse the model
- Better to compose smaller tools

### 5. Make Tools Composable
```ts
// Good: tools work together
[
  "get_customer",
  "list_orders",
  "get_order_details",
  "track_shipment"
]

// Bad: overlapping/conflicting
[
  "get_customer_and_orders",
  "get_everything",
  "get_customer",
  "list_orders"
]
```

## Test Cases

1. **Basic setup:** Server initializes and returns tool list
2. **Tool count:** Correct number of tools returned
3. **Tool names:** All tool names are valid (alphanumeric, underscore)
4. **Descriptions:** All tools have meaningful descriptions
5. **Schema validity:** Input schemas are well-formed JSON Schema
6. **Required fields:** All required parameters are specified
7. **No duplicates:** No duplicate tool names
8. **Response message:** Confirmation message is clear and accurate

## Real-World MCP Servers

### Example 1: Anthropic's Official MCP Servers
```
├── Filesystem Server (read/write files)
├── Database Server (execute queries)
├── Slack Server (send messages, read channels)
├── GitHub Server (create issues, read repos)
└── Web Server (fetch URLs)
```

### Example 2: Building a Custom Server (Pseudo-code)
```ts
import Anthropic from "@anthropic-ai/sdk";

const server = {
  tools: [
    {
      name: "database_query",
      description: "Execute a SELECT query (read-only)",
      // ...
    }
  ]
};

const client = new Anthropic();
const response = await client.messages.create({
  model: "claude-3-5-sonnet-20241022",
  max_tokens: 1024,
  tools: server.tools,
  messages: [
    {
      role: "user",
      content: "What are the top 10 customers by revenue?"
    }
  ]
});

// Handle tool calls from Claude
```

### Example 3: Enterprise Setup
```
┌──────────────────────────────────┐
│  Claude (via API)                │
└──────────┬───────────────────────┘
           │ MCP Protocol
┌──────────▼───────────────────────┐
│  MCP Router                       │
│  (validates, routes requests)     │
└──┬──────────────┬─────────────┬───┘
   │              │             │
┌──▼──┐      ┌────▼───┐    ┌──▼───┐
│Data │      │Content │    │Tools │
│Base │      │System  │    │Host  │
└─────┘      └────────┘    └──────┘
```

## Key Takeaways

1. **MCP is a standard protocol** for LLM-tool communication
2. **Tools are defined declaratively** with name, description, schema
3. **Choose tools carefully** — they should be safe, useful, composable
4. **Server advertises tools** — client (LLM) discovers and requests them
5. **Validation is critical** — validate every request before executing
6. **Composability > quantity** — many small tools beat few large tools
7. **Security first** — tools should have minimal permissions needed
