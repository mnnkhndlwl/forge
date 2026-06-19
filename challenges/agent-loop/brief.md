# Agent Loop

**Act 4 · Awakening**

You've given the model tools. Now teach it to *think*. An agent loop implements ReAct: **Reason** (what should I do?), **Act** (call a tool), **Observe** (what happened?), repeat until the goal is reached.

## The Problem: One-Shot Answers Aren't Enough

LLMs excel at generating text, but struggle with multi-step problems:
- "Write me a Python function that finds prime numbers up to N" → One shot works
- "Debug this broken test suite" → Requires iteration (read test → analyze failure → fix code → re-test)
- "Research and summarize the top 5 AI breakthroughs" → Requires multiple searches and synthesis

The solution: **An agent loop** that iterates: reason → act → observe → reason again.

## The ReAct Framework

ReAct stands for Reasoning + Acting. It's the core of modern agentic AI:

1. **Reason:** The model thinks about what to do next: "I need to search for X"
2. **Act:** The agent executes a tool/action: `search("X")`
3. **Observe:** The agent gets the result and shows it to the model: "Here's what I found"
4. **Reason:** The model reasons again with the new information

This loop repeats until the goal is achieved.

### Why Iteration Matters

**Example: Math problem solving**
```
User: "What is 25% of 88?"

One-shot (usually works):
Model: "25% of 88 is 22."

Example where iteration helps:
User: "I have $88. 25% goes to taxes. Then I spend half of what's left on rent.
       After rent, I put 10% of the remainder in savings. How much is left for food?"

One-shot (might get wrong):
Model: "You have $X left" (possibly wrong)

With iteration:
Step 1 (Reason): "I need to calculate step-by-step"
Step 1 (Act): calculate(88 * 0.25) → 22 (taxes)
Step 1 (Observe): After taxes: 88 - 22 = 66
Step 2 (Reason): "Now calculate rent (half of remaining)"
Step 2 (Act): calculate(66 * 0.5) → 33 (rent)
Step 2 (Observe): After rent: 66 - 33 = 33
Step 3 (Reason): "Now calculate savings (10% of remaining)"
Step 3 (Act): calculate(33 * 0.1) → 3.3 (savings)
Step 3 (Observe): For food: 33 - 3.3 = 29.7
Step 4 (Reason): "I've calculated the full sequence. Answer: $29.70"
Answer: $29.70 ✓
```

## Your Task

Implement `solve(problem: string): Promise<string>` that runs a ReAct loop:

1. Ask the model to reason about the problem (what should it do?)
2. Extract the action/tool it wants to take
3. Simulate the action and get a result
4. Show the result to the model ("Here's what I found...")
5. Repeat steps 1-4 until:
   - The model says "done" or indicates the problem is solved
   - OR max iterations (5) is reached
6. Return the final answer

## Available Actions

### search(query: string) → string
- Simulate a search for information
- Returns a mock search result related to the query
- Example: `search("capital of France")` → "Paris is the capital..."

### calculate(expression: string) → string
- Evaluate a mathematical expression
- Examples: `calculate("25 * 0.88")` → "22"
- Supports: +, -, *, /, sqrt(), etc.

### think(thought: string) → string
- Internal reasoning step (always succeeds)
- Used when the model needs to think before acting
- Example: `think("I need to break this into steps")` → "Thought noted."

## Implementation Guide

### Step 1: Define the Agent Loop Structure

```ts
interface Thought {
  action: "search" | "calculate" | "think" | "done";
  input?: string;
  reasoning: string;
}

async function agentLoop(
  problem: string,
  maxIterations: number = 5
): Promise<string> {
  let iterations = 0;
  let context = `Problem: ${problem}`;
  
  while (iterations < maxIterations) {
    iterations++;
    
    // REASON
    const thought = await askModelToReason(context);
    if (thought.action === "done") {
      return thought.reasoning;
    }
    
    // ACT
    const result = await executeAction(thought.action, thought.input);
    
    // OBSERVE
    context += `\n[Step ${iterations}] Action: ${thought.action}(${thought.input})\nResult: ${result}`;
  }
  
  return "Max iterations reached. Final context: " + context;
}
```

### Step 2: Ask the Model to Reason

```ts
async function askModelToReason(context: string): Promise<Thought> {
  const systemPrompt = `You are a reasoning agent. Given a problem and context, decide what to do next.
Respond with JSON: {"action": "search|calculate|think|done", "input": "...", "reasoning": "..."}

Available actions:
- search(query): Find information
- calculate(expression): Do math
- think(thought): Internal reasoning
- done: Problem is solved`;

  const response = await forge.llm({
    system: systemPrompt,
    prompt: `Context so far:\n${context}\n\nWhat's your next action?`,
    maxTokens: 200,
  });

  return JSON.parse(response.text);
}
```

### Step 3: Execute Actions

```ts
function executeAction(action: string, input: string): string {
  switch (action) {
    case "search":
      return simulateSearch(input);
    case "calculate":
      return evaluateExpression(input);
    case "think":
      return `Noted: ${input}`;
    case "done":
      return "Problem solved";
    default:
      return `Unknown action: ${action}`;
  }
}

function simulateSearch(query: string): string {
  const results: Record<string, string> = {
    "capital of france": "Paris is the capital of France.",
    "largest planet": "Jupiter is the largest planet in the solar system.",
    // ... more mock results
  };
  return results[query.toLowerCase()] || `No results for "${query}"`;
}

function evaluateExpression(expr: string): string {
  try {
    // Simple evaluation (in prod, use a proper math library)
    const result = Function('"use strict"; return (' + expr + ')')();
    return String(result);
  } catch {
    return `Invalid expression: ${expr}`;
  }
}
```

### Step 4: Loop Until Done

```ts
async function solve(problem: string): Promise<string> {
  let iterations = 0;
  const maxIterations = 5;
  let history = "";
  let currentContext = problem;

  while (iterations < maxIterations) {
    iterations++;

    // Ask model what to do
    const thought = await askModelToReason(
      `Problem: ${problem}\n\nHistory:\n${history}`
    );

    if (thought.action === "done") {
      return thought.reasoning;
    }

    // Execute the action
    const result = executeAction(thought.action, thought.input || "");

    // Log step
    history += `\nStep ${iterations}: ${thought.action}("${thought.input}") → ${result}`;
  }

  return `Reached max iterations (${maxIterations}). Best answer so far: ${history}`;
}
```

## Common Patterns

### Pattern 1: Multi-Step Calculation
```
Problem: "Calculate tax on $100 at 7.5%, then tip the waiter 18% of the pre-tax amount"

Step 1: Reason → "I need to calculate tax first"
Step 1: Act → calculate(100 * 0.075) → 7.5
Step 2: Reason → "Now calculate tip on original"
Step 2: Act → calculate(100 * 0.18) → 18
Step 3: Reason → "Sum everything"
Step 3: Act → calculate(100 + 7.5 + 18) → 125.5
Step 4: Reason → "Done"
Step 4: Act → done → "Total: $125.50"
```

### Pattern 2: Search-Based Reasoning
```
Problem: "Who won the 2024 Nobel Prize in Physics?"

Step 1: Reason → "I should search for this"
Step 1: Act → search("2024 Nobel Prize Physics") → "[result]"
Step 2: Reason → "I have the answer"
Step 2: Act → done → "Based on the search: [answer]"
```

### Pattern 3: Decomposition
```
Problem: "Build a summary of climate change impacts"

Step 1: Reason → "This is complex. I should search for different aspects"
Step 1: Act → search("climate change impacts on agriculture")
Step 2: Reason → "Good, now look at another angle"
Step 2: Act → search("climate change impacts on sea level")
Step 3: Reason → "Now I can synthesize"
Step 3: Act → think("Combining agriculture + sea level impacts...")
Step 4: Reason → "Ready to summarize"
Step 4: Act → done → "[complete summary]"
```

## Edge Cases & Safety

### Hallucinated Actions
If the model makes up an action name:
```json
{"action": "lookup_database", ...}
```

**Handle gracefully:**
```ts
if (!["search", "calculate", "think", "done"].includes(thought.action)) {
  context += `\nError: Unknown action "${thought.action}". Use search, calculate, think, or done.`;
  continue; // Ask again
}
```

### Infinite Loops
If the model keeps repeating the same action:
```ts
if (iterations > maxIterations) {
  return "Agent could not solve problem within iteration limit.";
}
```

### Malformed JSON
If the model doesn't return valid JSON:
```ts
try {
  const thought = JSON.parse(response.text);
} catch {
  return "Failed to parse model response.";
}
```

## Test Cases

1. **Simple calculation:** "What is 25 * 4?" → Uses calculate action once
2. **Multi-step math:** Problem requiring multiple calculations
3. **Search-based:** Problem requiring information lookup
4. **Mixed actions:** Problem using search + calculate + think
5. **Early termination:** Agent recognizes answer and calls "done" early
6. **Max iterations:** Reaches 5 iterations without solving
7. **Invalid action:** Model tries to use nonexistent action; gracefully handled
8. **Malformed JSON:** Model doesn't return proper JSON; handled

## Real-World Agentic Systems

### OpenAI Assistants API
```python
from openai import OpenAI

client = OpenAI()
assistant = client.beta.assistants.create(
  name="Math Tutor",
  instructions="You help students with math problems.",
  tools=[{"type": "code_interpreter"}],
  model="gpt-4"
)

# The API runs the ReAct loop internally
```

### LangChain ReAct
```python
from langchain import AgentExecutor, ReActSingleInputOutputParser
from langchain.agents import tool

@tool
def search(query: str) -> str:
  return f"Results for {query}"

agent = ReActSingleInputOutputParser.from_llm_and_tools(
  llm=llm,
  tools=[search],
)
```

### Anthropic Claude with Tool Use
```python
messages = [{"role": "user", "content": "Problem: ..."}]
tools = [{"name": "search", ...}, {"name": "calculate", ...}]

while not done:
  response = client.messages.create(
    model="claude-3-5-sonnet",
    messages=messages,
    tools=tools
  )
  
  if response.stop_reason == "tool_use":
    # Execute tool, add to messages
    messages.append({"role": "assistant", "content": response.content})
    messages.append({"role": "user", "content": tool_result})
  else:
    done = True
```

## Key Takeaways

1. **Agents iterate:** Reason → Act → Observe → Repeat
2. **Tools extend capabilities:** search, calculate, think, etc.
3. **Context matters:** Feed results back to model for next iteration
4. **Termination:** Agent decides when problem is solved
5. **Safety limits:** Cap iterations to prevent infinite loops
6. **Error handling:** Gracefully handle malformed responses
7. **Composability:** Combine actions for complex problems
