# Tool Use

**Act 3 · Hands**

Models can't execute code or call APIs by themselves. Teach the model to *decide* when to use tools, describe what it wants, and you'll validate and execute the call. This is function calling / tool use — the bridge between language and action.

## The Problem: Statelets vs. Agents

LLMs are fundamentally stateless and powerless:
- They can't update a database
- They can't fetch real-time data (stock prices, weather)
- They can't run arbitrary code
- They can't send emails or make API calls

Giving LLMs tools solves this. You define a set of actions the model can *request*, validate those requests, and then execute them. The model becomes an agent that can interact with the world.

## Tool Use Architecture

### 1. Define Available Tools

Tell the model what tools exist and what they do:

```
Available tools:
- calculator(expression: string) → Evaluates mathematical expressions
- weather(city: string) → Returns current weather for a city
- translator(text: string, lang: string) → Translates text to a language
```

### 2. Prompt for Tool Use

Ask the model to use tools when appropriate:

```
You are a helpful assistant. You have access to the following tools.
When the user asks you to do something that requires a tool, respond with:
{"tool": "name", "args": {"param": "value"}}

User request: [user input]
```

### 3. Model Proposes a Tool Call

The model might respond:
```json
{"tool": "calculator", "args": {"expression": "25 * 4"}}
```

### 4. Validate the Proposal

Check that:
- The tool exists
- The arguments match the tool's schema
- The arguments are safe (no injection attacks)

### 5. Execute and Return Result

```ts
const result = calculator("25 * 4"); // → "100"
return result;
```

### 6. Optional: Chaining

The model can chain tool calls:
```
First, I'll convert currency: [call exchange rate tool]
Now I'll calculate tax: [call calculator tool]
```

## Your Task

Implement `toolUse(userRequest: string): Promise<string>` that:

1. Takes a user request like "What's 25 times 4?" or "What's the weather in London?"
2. Prompts the model to decide which tool to use
3. Parses the model's JSON response
4. Validates the tool exists and arguments are valid
5. Executes the tool
6. Returns the result to the user

## Available Tools

### calculator(expression: string)
- **Purpose:** Evaluate mathematical expressions
- **Valid input:** `"25 + 30"`, `"100 * 0.15"`, `"sqrt(16)"`
- **Returns:** The numeric result as a string

### weather(city: string)
- **Purpose:** Look up weather for a city
- **Valid input:** City name like `"London"`, `"New York"`
- **Returns:** A sentence like `"Weather in London: Cloudy, 15°C"`

### translator(text: string, lang: string)
- **Purpose:** Translate text to a target language
- **Valid input:** `text` can be anything, `lang` is a language code like `"es"` (Spanish), `"fr"` (French), `"de"` (German)
- **Returns:** The translated text

## Implementation Guide

### Step 1: Define the Tool Schema

```ts
interface Tool {
  name: string;
  description: string;
  params: Record<string, { type: string; description: string }>;
}

const TOOLS: Tool[] = [
  {
    name: "calculator",
    description: "Evaluates mathematical expressions",
    params: {
      expression: {
        type: "string",
        description: "Math expression like '25 * 4' or 'sqrt(100)'"
      }
    }
  },
  // ... more tools
];
```

### Step 2: Build the System Prompt

```ts
const toolDescriptions = TOOLS.map(t => 
  `- ${t.name}(${Object.keys(t.params).join(", ")}): ${t.description}`
).join("\n");

const systemPrompt = `You are a helpful assistant with access to tools. 
When you need to use a tool, respond with ONLY a JSON object (no explanation):
{"tool": "tool_name", "args": {"param1": "value1", "param2": "value2"}}

Available tools:
${toolDescriptions}`;
```

### Step 3: Ask the Model

```ts
const response = await forge.llm({
  system: systemPrompt,
  prompt: userRequest,
  maxTokens: 200,
});
```

### Step 4: Parse the Response

```ts
let toolCall;
try {
  toolCall = JSON.parse(response.text);
  if (!toolCall.tool || !toolCall.args) {
    throw new Error("Invalid format");
  }
} catch {
  return "I couldn't parse a tool request from that. Please try again.";
}
```

### Step 5: Validate the Tool

```ts
const tool = TOOLS.find(t => t.name === toolCall.tool);
if (!tool) {
  return `Tool '${toolCall.tool}' not found.`;
}

// Validate arguments
for (const [paramName, paramSchema] of Object.entries(tool.params)) {
  if (!(paramName in toolCall.args)) {
    return `Missing argument: ${paramName}`;
  }
  // Type validation
  if (typeof toolCall.args[paramName] !== paramSchema.type) {
    return `Invalid type for ${paramName}: expected ${paramSchema.type}`;
  }
}
```

### Step 6: Execute

```ts
let result: string;
switch (toolCall.tool) {
  case "calculator":
    result = evaluateExpression(toolCall.args.expression);
    break;
  case "weather":
    result = getWeather(toolCall.args.city);
    break;
  case "translator":
    result = translate(toolCall.args.text, toolCall.args.lang);
    break;
  default:
    result = "Unknown tool";
}
return result;
```

## Safety Considerations

### Input Validation
Always validate arguments before executing:
- **Math:** Ensure it's a valid expression (no code injection)
- **City:** Check length, alphanumeric only
- **Language code:** Whitelist valid codes

### Injection Prevention
```ts
// Bad: Don't do this
eval(userInput); // ❌ Arbitrary code execution

// Good: Strict validation
if (!/^[\d+\-*/().\s]+$/.test(expression)) {
  return "Invalid math expression";
}
```

### Rate Limiting
In production, implement rate limits to prevent abuse:
```ts
if (requestCount > MAX_REQUESTS_PER_MINUTE) {
  return "Rate limit exceeded";
}
```

### Tool-Specific Constraints
- **Calculator:** Limit expression length (prevent ReDoS)
- **Weather:** Validate city name format
- **Translator:** Rate-limit translation calls

## Common Pitfalls

1. **Trusting the model blindly:** The model might hallucinate tool names. Always validate.
2. **Poor error messages:** When validation fails, explain what went wrong so the model can retry correctly.
3. **No argument validation:** A model might pass `null`, `undefined`, or wrong types.
4. **Unhandled tool errors:** If tool execution fails, handle gracefully and return a readable error.
5. **Missing fallback:** If no tool fits the request, provide a helpful response rather than erroring.

## Test Cases

1. **Simple calculator:** "What is 25 times 4?" → Uses calculator → Returns "100"
2. **Weather query:** "What's the weather in London?" → Uses weather → Returns weather info
3. **Translation:** "Translate 'hello' to Spanish" → Uses translator → Returns "hola"
4. **Multiple arguments:** Request that requires multiple arguments in the right types
5. **Invalid tool:** User asks for something not in the tool list → Graceful error
6. **Hallucinated args:** Model gets args slightly wrong; validation catches it
7. **No tool needed:** Request is answerable without tools; model answers directly
8. **Chained calls:** One tool call leads to another (optional, advanced)

## Real-World Tool Use

### OpenAI Function Calling API
```json
{
  "tools": [
    {
      "type": "function",
      "function": {
        "name": "get_weather",
        "parameters": {
          "type": "object",
          "properties": {
            "location": {"type": "string"}
          },
          "required": ["location"]
        }
      }
    }
  ]
}
```

### Anthropic Tool Use (Native)
Claude natively supports `<tool_use>` blocks:
```xml
<tool_use>
  <invoke name="calculator">
    <parameter name="expression">25 * 4</parameter>
  </invoke>
</tool_use>
```

### LangChain Integration
```python
from langchain.agents import initialize_agent, Tool

tools = [
  Tool(name="Calculator", func=calculator, description="Math tool"),
]
agent = initialize_agent(tools, llm, agent="zero-shot-react-agent")
agent.run("What is 25 times 4?")
```

## Key Takeaways

1. **Tools give LLMs power** to interact with the world
2. **Models propose, humans validate** — never execute untrusted code
3. **Validate everything:** Tool name, arguments, types, length
4. **Clear error messages** help models self-correct
5. **Design tools carefully** — they should be composable and safe
6. **Document tools well** — good descriptions help models choose the right tool
