# Tool Use

**Act 3 · Hands**

Models can't execute code or call APIs by themselves. Teach the model to *decide*
when to use tools, describe what it wants, and you'll validate and execute the call.
This is function calling / tool use — the bridge between language and action.

## Your task

Implement `toolUse(userRequest: string): Promise<string>` that:

1. Asks the model to decide **which tool** to use for the user's request
2. Extracts the tool name and arguments from the model's response
3. **Validates** the tool call (make sure the tool exists and args are valid)
4. **Executes** the tool (stub tools: `calculator`, `weather`, `translator`)
5. Returns the result

## Available tools

- `calculator(expression: string)` → evaluates math
- `weather(city: string)` → looks up weather
- `translator(text: string, lang: string)` → translates text

## How it works

The model doesn't *call* functions; it *proposes* them. You parse the proposal,
validate it, and decide whether to run it. This is how you keep the model safe
(no arbitrary code execution) while giving it power.

## Tips

- Ask the model to output tool calls as JSON: `{tool: "name", args: {...}}`
- Validate arguments before executing (e.g., `expression` must be a math string)
- Return a clear error if the tool or args are invalid
