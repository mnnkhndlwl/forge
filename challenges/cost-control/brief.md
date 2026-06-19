# Cost Control

**Act 5 · Prod War (continued)**

LLM calls are expensive. Your agents must be frugal. Implement cost-aware logic: shorter prompts, cheaper models for simple tasks, caching, batching.

## The Economics of LLMs

### Token Costs (Approximate, as of 2024)

| Model | Input Cost | Output Cost |
|-------|-----------|------------|
| Claude Haiku | $0.80/1M tokens | $4/1M tokens |
| Claude Sonnet | $3/1M tokens | $15/1M tokens |
| Claude Opus | $15/1M tokens | $75/1M tokens |
| GPT-4o | $5/1M tokens | $15/1M tokens |

**Real example:** 1000 LLM calls with 500 input tokens each:
- Using Haiku: $0.40 per call × 1000 = **$400**
- Using Sonnet: $1.50 per call × 1000 = **$1500**
- Using Opus: $7.50 per call × 1000 = **$7500**

**Result:** Choosing the right model can save you thousands of dollars.

## Cost Reduction Strategies

### Strategy 1: Model Selection

Use the cheapest model capable of doing the task:

```ts
type TaskComplexity = "trivial" | "simple" | "moderate" | "complex" | "reasoning";

function selectModel(complexity: TaskComplexity): string {
  switch (complexity) {
    case "trivial":
      return "claude-haiku"; // Fastest, cheapest
    case "simple":
      return "claude-haiku";
    case "moderate":
      return "claude-sonnet"; // Balanced
    case "complex":
      return "claude-sonnet";
    case "reasoning":
      return "claude-opus"; // Most capable, priciest
    default:
      return "claude-sonnet";
  }
}

// Examples
selectModel("trivial"); // "What's 2+2?" → Haiku
selectModel("reasoning"); // "Write a PhD thesis on quantum computing" → Opus
```

### Strategy 2: Prompt Optimization

Shorter prompts = fewer tokens = lower cost.

**Before (verbose):**
```
You are a highly skilled data analyst with expertise in financial analysis, 
market trends, and economic forecasting. You have spent 20 years analyzing 
global markets and understand nuances that others miss.

Your task is to analyze this customer data and provide insights. Be thorough,
detailed, and consider all angles.

[1000 words of context]

Now, analyze this data.
```
**Tokens:** ~2000

**After (concise):**
```
Analyze this customer data for key metrics:
- Purchase frequency
- Avg order value
- Churn risk

[Minimal context, only necessary details]
```
**Tokens:** ~150

**Savings:** 87.5% reduction

### Strategy 3: Caching

If you call the LLM multiple times with the same context (like RAG):

**Without caching (each call costs full price):**
```
Call 1: Prompt (300 tokens) → Response (100 tokens) = $1.50
Call 2: Prompt (300 tokens) → Response (150 tokens) = $2.25
Call 3: Prompt (300 tokens) → Response (120 tokens) = $2.10
Total: $5.85
```

**With caching (context cached after first call):**
```
Call 1: Prompt (300 tokens) → Response (100 tokens) = $1.50
Call 2: Cached context (300 tokens, 90% discount) + (50 tokens new) → Response = $0.25
Call 3: Cached context (300 tokens, 90% discount) + (40 tokens new) → Response = $0.20
Total: $1.95 (67% savings!)
```

### Strategy 4: Batching

Process multiple requests in one call instead of many:

**Without batching:**
```
Request 1: "Translate 'hello' to Spanish" → "hola" (100 tokens, $0.30)
Request 2: "Translate 'goodbye' to Spanish" → "adiós" (100 tokens, $0.30)
Request 3: "Translate 'thank you' to Spanish" → "gracias" (100 tokens, $0.30)
Total: 3 calls, $0.90
```

**With batching:**
```
Request all 3: "Translate these to Spanish: hello, goodbye, thank you"
→ "hola, adiós, gracias" (200 tokens, $0.60)
Total: 1 call, $0.60 (33% savings)
```

## Your Task

Implement `optimizeCall(prompt: string, budget: number): Promise<string>` that:

1. **Estimates token cost** of the prompt
2. **Selects the cheapest model** capable of handling it
3. **Optimizes the prompt** if it would exceed budget
4. **Executes and returns** the result

For example:
- If prompt is ~100 tokens and budget is $5 → Use Haiku
- If prompt is ~5000 tokens and budget is $2 → Truncate or reject
- If prompt is ambiguous complexity → Classify it first (cheap model) then route to appropriate model

## Implementation Guide

### Step 1: Estimate Token Count

```ts
function estimateTokens(text: string): number {
  // Rough heuristic: 1 token ≈ 4 characters
  // (Claude's actual encoding is more complex, but this is close)
  return Math.ceil(text.length / 4);
}

function estimateCost(inputTokens: number, outputTokens: number, model: string): number {
  const rates: Record<string, { input: number; output: number }> = {
    "claude-haiku": { input: 0.80 / 1_000_000, output: 4 / 1_000_000 },
    "claude-sonnet": { input: 3 / 1_000_000, output: 15 / 1_000_000 },
    "claude-opus": { input: 15 / 1_000_000, output: 75 / 1_000_000 },
  };
  
  const rate = rates[model];
  return (inputTokens * rate.input) + (outputTokens * rate.output);
}
```

### Step 2: Select Model Based on Budget

```ts
function selectModelForBudget(
  estimatedInputTokens: number,
  estimatedOutputTokens: number,
  budget: number
): string {
  // Try models from cheapest to most capable
  const models = ["claude-haiku", "claude-sonnet", "claude-opus"];
  
  for (const model of models) {
    const cost = estimateCost(estimatedInputTokens, estimatedOutputTokens, model);
    if (cost <= budget) {
      return model;
    }
  }
  
  // If still over budget, suggest rejection
  return null; // No model fits budget
}
```

### Step 3: Classify Complexity

For ambiguous prompts, use a cheap classification pass:

```ts
async function classifyComplexity(prompt: string): Promise<TaskComplexity> {
  const response = await forge.llm({
    prompt: `Classify this task's complexity (trivial/simple/moderate/complex/reasoning):
${prompt}

Respond with just the word.`,
    maxTokens: 10,
    // Use cheapest model for classification
  });
  
  return response.text.toLowerCase().trim() as TaskComplexity;
}
```

### Step 4: Optimize Prompt if Over Budget

```ts
function optimizePrompt(prompt: string, targetTokens: number): string {
  // Strategy 1: Remove verbose explanations
  let optimized = prompt
    .replace(/^You are an? .*?\.\s*/gi, "") // Remove persona
    .replace(/Please provide detailed.*?\./gi, ""); // Remove unnecessary instructions
  
  // Strategy 2: Abbreviate
  optimized = optimized
    .replace(/unfortunately/gi, "")
    .replace(/however/gi, "") // Remove filler words
    .replace(/\s+/g, " "); // Remove extra whitespace
  
  // Strategy 3: Truncate if still too long
  const estimatedTokens = estimateTokens(optimized);
  if (estimatedTokens > targetTokens) {
    const maxChars = Math.floor((targetTokens * 4) * 0.9);
    optimized = optimized.substring(0, maxChars) + "...";
  }
  
  return optimized;
}
```

### Step 5: Execute the Optimized Call

```ts
export async function optimizeCall(
  prompt: string,
  budget: number
): Promise<string> {
  try {
    // Estimate tokens
    const estimatedInputTokens = estimateTokens(prompt);
    const estimatedOutputTokens = 200; // Typical response size
    
    // Select model based on budget
    const model = selectModelForBudget(estimatedInputTokens, estimatedOutputTokens, budget);
    
    if (!model) {
      // Over budget even with cheapest model
      const optimized = optimizePrompt(prompt, Math.floor(budget / 0.80) * 4); // Rough reverse calc
      
      if (estimateTokens(optimized) > estimateTokens(prompt) * 0.5) {
        return `Prompt too expensive for budget of $${budget}. Truncated and retrying.`;
      }
      
      return "Budget exceeded. Unable to optimize prompt further.";
    }
    
    // Execute with selected model
    const response = await forge.llm({
      prompt,
      maxTokens: 300,
      // Note: In real impl, would set model here
    });
    
    return response.text;
  } catch (error) {
    return `Error: ${error}`;
  }
}
```

## Real-World Cost Control Examples

### Example 1: Classification Pipeline

```ts
// Cheap: Classify user intent (Haiku)
const intent = await classify(userInput); // $0.01

// Expensive: Route based on intent
if (intent === "complex_analysis") {
  const result = await opusCall(userInput); // $0.50
} else {
  const result = await haikuCall(userInput); // $0.01
}
```

### Example 2: Hierarchical Retrieval

```ts
// Cheap: Search keywords (Haiku)
const candidates = await keywordSearch(query); // $0.01

// Filter to top 3
const filtered = candidates.slice(0, 3);

// Expensive: Re-rank and synthesize (Sonnet)
const final = await rerankAndSynthesize(filtered); // $0.10
```

### Example 3: Caching System Context

```ts
// First call with full context
const systemContext = `You are a customer support bot...
[100 page knowledge base]`;

const response1 = await llm.call({
  system: systemContext, // 10000 tokens
  prompt: "How do I reset my password?",
});

// Subsequent calls (context cached at 90% discount)
const response2 = await llm.call({
  system: systemContext, // Now cached, ~10% cost
  prompt: "How do I update my billing?",
});

// Savings: (9000 cached tokens) * 0.90 discount
```

## Budget Scenarios

### Scenario 1: Tight Budget
Budget: $0.50 per call
- Input tokens: ~500
- Use Haiku only
- Aggressive prompt optimization
- No context caching

### Scenario 2: Medium Budget
Budget: $5 per call
- Input tokens: ~5000
- Use Sonnet for moderate tasks
- Haiku for simple classification
- Selective caching

### Scenario 3: Generous Budget
Budget: $50 per call
- Input tokens: ~50000
- Use Opus for reasoning tasks
- Full context caching
- Multi-agent orchestration

## Test Cases

1. **Simple task, tight budget** → Uses Haiku, returns answer within budget
2. **Complex task, tight budget** → Optimizes prompt, still fits
3. **Over budget** → Rejects or suggests optimization
4. **Model selection** → Picks cheapest capable model
5. **Classification → Routing** → Classifies cheaply, routes to appropriate model
6. **Prompt optimization** → Shortens verbose prompt by 50%+ while maintaining meaning

## Monitoring in Production

```ts
interface CallMetrics {
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  latencyMs: number;
  timestamp: Date;
}

// Track all calls
const metrics: CallMetrics[] = [];

// Aggregate by day
const dailySpend = aggregateByDay(metrics);
// If spending > budget: alert, throttle, or degrade

// Monitor cost trends
const trend = calculateTrend(dailySpend);
if (trend > 20) { // 20% increase
  console.alert("Spending increased 20%!");
}
```

## Key Takeaways

1. **Model selection is powerful** — Haiku costs 87.5% less than Opus
2. **Token optimization matters** — Shorter prompts = proportional savings
3. **Caching scales** — Reusing context can 60-90% off second+ calls
4. **Batching saves** — Process multiple requests in one call
5. **Classify first** — Route complex vs. simple tasks appropriately
6. **Monitor continuously** — Track spending and set alerts
7. **Budget gates** — Fail gracefully if over budget; don't just error
