# Ship Ready

**Act 6 · Frontier (final)**

Your agents work. Now ship them. Add observability (logging), monitoring (metrics), and error handling so you can run them reliably in production.

## The Gap: Dev to Production

Your agent works perfectly in development:
- You debug with print statements
- You run it once and see the result
- If it fails, you re-run with different inputs
- You manually track how many tokens you used

**In production:**
- Thousands of users run it daily
- You can't manually debug each failure
- You need to understand what went wrong (was it your code? bad input? LLM issue?)
- You need to track costs and performance
- Downtime costs money

**Solution:** Instrumentation (logging, metrics, error handling) that makes production operation possible.

## What is Instrumentation?

Instrumentation = Adding telemetry to your code so you can:
1. **Debug problems** — Log what happened at each step
2. **Monitor health** — Track metrics over time
3. **Alert on issues** — Know when something breaks
4. **Improve performance** — Identify bottlenecks

### Three Pillars of Observability

1. **Logs** — What happened? (discrete events)
   - "Call to LLM succeeded"
   - "User input validation failed"
   - "Tokens exceeded budget"

2. **Metrics** — Quantified behavior (aggregated over time)
   - "Average latency: 250ms"
   - "Token usage per request: 350"
   - "Error rate: 0.5%"

3. **Traces** — Full request flow (end-to-end)
   - Start → LLM call (100ms) → Processing (50ms) → Response (2ms) → End
   - Shows which step is slow

## Your Task

Implement `instrumentAgent(agent: Function): Function` that:

1. **Wraps an agent function** with instrumentation
2. **Logs start/end** of each execution
3. **Tracks metrics** (latency, tokens, errors)
4. **Returns the instrumented function** that behaves identically but is observable

The instrumented function should:
- Have the same signature as the original
- Return the same result
- But record telemetry for monitoring

## Implementation Guide

### Step 1: Define Metrics Structure

```ts
interface ExecutionMetrics {
  functionName: string;
  startTime: Date;
  endTime?: Date;
  latencyMs?: number;
  
  // For LLM calls
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  cost?: number;
  
  // Health
  success: boolean;
  error?: string;
  errorType?: string;
  
  // Context
  userId?: string;
  requestId: string;
  tags?: Record<string, string>;
}

// Store metrics
const metricsStorage: ExecutionMetrics[] = [];
```

### Step 2: Create a Logging Utility

```ts
class Logger {
  private context: Record<string, any> = {};

  setContext(key: string, value: any) {
    this.context[key] = value;
  }

  log(level: "info" | "warn" | "error", message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const entry = {
      timestamp,
      level,
      message,
      context: this.context,
      data,
    };

    // In prod, send to logging service (Datadog, CloudWatch, etc.)
    console.log(JSON.stringify(entry));

    // Also store locally
    metricsStorage.push({
      ...entry,
      success: level !== "error",
      error: level === "error" ? message : undefined,
    } as ExecutionMetrics);
  }

  info(message: string, data?: any) {
    this.log("info", message, data);
  }

  warn(message: string, data?: any) {
    this.log("warn", message, data);
  }

  error(message: string, data?: any) {
    this.log("error", message, data);
  }
}
```

### Step 3: Implement Instrumentation Wrapper

```ts
export function instrumentAgent(agent: Function): Function {
  return async function (...args: any[]) {
    const requestId = generateRequestId();
    const logger = new Logger();
    logger.setContext("requestId", requestId);
    logger.setContext("function", agent.name);

    const startTime = Date.now();
    const metrics: ExecutionMetrics = {
      functionName: agent.name,
      startTime: new Date(),
      success: false,
      requestId,
    };

    try {
      logger.info(`Starting ${agent.name}`, { args });

      // Call the actual agent
      const result = await agent(...args);

      const endTime = Date.now();
      metrics.endTime = new Date();
      metrics.latencyMs = endTime - startTime;
      metrics.success = true;

      logger.info(`Completed ${agent.name}`, {
        latencyMs: metrics.latencyMs,
        resultLength: result?.length || 0,
      });

      // Track metrics
      recordMetrics(metrics);

      return result;
    } catch (error) {
      const endTime = Date.now();
      metrics.endTime = new Date();
      metrics.latencyMs = endTime - startTime;
      metrics.success = false;
      metrics.error = String(error);
      metrics.errorType = error?.constructor?.name || "Unknown";

      logger.error(`Failed in ${agent.name}`, {
        error: String(error),
        latencyMs: metrics.latencyMs,
      });

      // Track metrics
      recordMetrics(metrics);

      // Re-throw so caller sees the error
      throw error;
    }
  };
}
```

### Step 4: Track Metrics

```ts
function recordMetrics(metrics: ExecutionMetrics) {
  metricsStorage.push(metrics);

  // Send to monitoring service
  // sendToMonitoring(metrics);

  // Example: Alert if latency is high
  if (metrics.latencyMs && metrics.latencyMs > 5000) {
    console.warn(`Slow execution detected: ${metrics.functionName} took ${metrics.latencyMs}ms`);
  }

  // Example: Alert on errors
  if (!metrics.success) {
    console.error(`Execution failed: ${metrics.error}`);
  }
}
```

### Step 5: Aggregate and Report

```ts
interface AggregatedMetrics {
  totalRequests: number;
  successCount: number;
  failureCount: number;
  errorRate: number;
  avgLatencyMs: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  totalTokens: number;
  totalCost: number;
}

function aggregateMetrics(): AggregatedMetrics {
  const metrics = metricsStorage;

  const latencies = metrics
    .filter(m => m.latencyMs)
    .map(m => m.latencyMs!)
    .sort((a, b) => a - b);

  const percentile = (arr: number[], p: number) => {
    const index = Math.ceil((p / 100) * arr.length) - 1;
    return arr[index];
  };

  return {
    totalRequests: metrics.length,
    successCount: metrics.filter(m => m.success).length,
    failureCount: metrics.filter(m => !m.success).length,
    errorRate: (metrics.filter(m => !m.success).length / metrics.length) * 100,
    avgLatencyMs: latencies.reduce((a, b) => a + b, 0) / latencies.length,
    p50LatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    p99LatencyMs: percentile(latencies, 99),
    totalTokens: metrics.reduce((sum, m) => sum + (m.totalTokens || 0), 0),
    totalCost: metrics.reduce((sum, m) => sum + (m.cost || 0), 0),
  };
}
```

## Logging Best Practices

### DO: Log Actionable Events

```ts
// Good: Specific, actionable
logger.info("LLM call succeeded", {
  model: "claude-sonnet",
  tokens: 256,
  latencyMs: 1200,
});

// Bad: Too vague
logger.info("Call finished");
```

### DO: Include Context

```ts
// Good: Rich context
logger.error("Rate limit exceeded", {
  userId: "user_123",
  endpoint: "/api/chat",
  retryAfterSeconds: 60,
  currentRequests: 500,
});

// Bad: Missing context
logger.error("Rate limit");
```

### DO: Avoid Logging Secrets

```ts
// Good: Redact sensitive data
logger.info("Auth succeeded", {
  userId: user.id,
  // Don't log: user.password, api_key, token, etc.
});

// Bad: Logs sensitive data
logger.info("Auth succeeded", { user });
```

## Metrics to Track

### Latency
```ts
// Histogram of response times
// Shows if most requests are fast or if there are outliers

metrics: {
  p50: 200ms, // 50% of requests finish in < 200ms
  p95: 800ms, // 95% finish in < 800ms
  p99: 2000ms, // 99% finish in < 2 seconds
  max: 15000ms, // Worst case
}
```

### Token Usage
```ts
// Per request, per user, per day
metrics: {
  avgTokensPerRequest: 350,
  totalTokensPerDay: 1_000_000,
  costPerDay: $300,
  costProjectedPerMonth: $9_000,
}
```

### Error Rate
```ts
// Percentage of requests that fail
metrics: {
  errorRate: 0.5%, // 0.5% of requests error
  commonErrors: {
    "Rate limit exceeded": 40%,
    "Invalid input": 35%,
    "LLM timeout": 25%,
  },
}
```

### Availability
```ts
// What % of time is the service working?
metrics: {
  uptimePercentage: 99.9%,
  downtimeMinutesPerDay: 1.4,
  SLA: "99.9% uptime",
}
```

## Dashboards (Examples)

### Health Dashboard
```
┌─────────────────────────────────┐
│ Last 24 Hours                    │
├─────────────────────────────────┤
│ Requests: 50,000                 │
│ Success: 99.5%                   │
│ P95 Latency: 750ms               │
│ Errors: 250                       │
└─────────────────────────────────┘
```

### Cost Dashboard
```
┌─────────────────────────────────┐
│ Token Usage (Today)              │
├─────────────────────────────────┤
│ Total: 5M tokens                 │
│ Input: 3M @ $3/1M = $9           │
│ Output: 2M @ $15/1M = $30        │
│ Total Cost: $39                  │
│ Projected/Month: $1,170          │
└─────────────────────────────────┘
```

## Alerting Rules

```ts
const ALERTS = [
  {
    name: "High error rate",
    condition: (metrics) => metrics.errorRate > 5,
    severity: "critical",
    action: "page on-call engineer",
  },
  {
    name: "P95 latency spike",
    condition: (metrics) => metrics.p95LatencyMs > 2000,
    severity: "warning",
    action: "log incident, notify team",
  },
  {
    name: "Daily cost exceeded",
    condition: (metrics) => metrics.totalCost > 500,
    severity: "warning",
    action: "notify engineering lead",
  },
  {
    name: "Low availability",
    condition: (metrics) => metrics.uptimePercentage < 99,
    severity: "critical",
    action: "trigger incident response",
  },
];
```

## Example: Instrumented Agent Usage

```ts
// Original agent (uninstrumented)
async function myAgent(input: string): Promise<string> {
  const response = await forge.llm({ prompt: input });
  return response.text;
}

// Wrap with instrumentation
const instrumentedAgent = instrumentAgent(myAgent);

// Use it like normal
const result = await instrumentedAgent("Hello world");

// But now you get:
// - Logs showing execution details
// - Metrics in storage
// - Can generate dashboards
// - Can set alerts

// Get aggregated metrics
const stats = aggregateMetrics();
console.log(`Error rate: ${stats.errorRate}%`);
console.log(`P95 latency: ${stats.p95LatencyMs}ms`);
```

## Test Cases

1. **Successful execution** → Logs success, records latency
2. **Failed execution** → Logs error, records failure
3. **Token tracking** → Records tokens used and cost
4. **Performance metrics** → Calculates p50, p95, p99 latencies
5. **Error aggregation** → Groups errors by type
6. **Cost tracking** → Sums total cost from multiple calls
7. **High latency alert** → Detects and alerts on slow requests

## Real-World Monitoring Stacks

### Datadog (Enterprise)
```python
from datadog import statsd

@statsd.timed("my_agent.execution")
async def my_agent(input):
  statsd.histogram("my_agent.tokens", tokens)
  statsd.increment("my_agent.success", tags=["model:opus"])
  return result
```

### Open Telemetry (Standard)
```python
from opentelemetry import metrics, trace

tracer = trace.get_tracer(__name__)
meter = metrics.get_meter(__name__)

with tracer.start_as_current_span("agent_execution"):
  counter = meter.create_counter("agent.calls")
  histogram = meter.create_histogram("agent.latency")
  counter.add(1)
  histogram.record(latency_ms)
```

### Custom (Self-Hosted)
```python
# Log to file
import json
with open("agent_logs.jsonl", "a") as f:
  f.write(json.dumps({
    "timestamp": now,
    "function": name,
    "latency_ms": latency,
    "success": True,
    "tokens": 256,
  }) + "\n")

# Analyze with Python/SQL
import pandas as pd
logs = pd.read_json("agent_logs.jsonl", lines=True)
print(logs["latency_ms"].quantile([0.5, 0.95, 0.99]))
```

## Key Takeaways

1. **Instrumentation is essential** — You can't operate what you can't observe
2. **Three pillars: logs, metrics, traces** — Each serves different purposes
3. **Log actionable events** — Not every line, but important transitions
4. **Track key metrics** — Latency, tokens, errors, cost
5. **Set alerts early** — Proactive vs. reactive fixes
6. **Dashboard enables debugging** — Visual trends reveal problems
7. **Instrumentation pays for itself** — Saves hours of debugging in production
