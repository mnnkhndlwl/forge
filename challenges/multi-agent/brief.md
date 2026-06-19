# Multi-Agent

**Act 6 · Frontier**

Complex problems need specialist agents. Implement a coordinator that delegates tasks to specialized agents (researcher, writer, editor) and synthesizes results.

## The Problem: Jack of All Trades, Master of None

A single agent is mediocre at everything:
- Writing research papers? Good at research, mediocre at writing
- Writing marketing copy? Good at writing, bad at research
- Editing code? Not specialized in any programming language

**Solution:** Multi-agent systems with specialists that collaborate.

## Multi-Agent Architecture

### The Coordinator Pattern

```
┌─────────────────────────────────────────┐
│  Coordinator                             │
│  - Breaks task into subtasks             │
│  - Dispatches to specialists             │
│  - Synthesizes results                   │
└──────────┬──────────────────────────────┘
           │
    ┌──────┼──────┬──────────┐
    │      │      │          │
┌───▼──┐┌──▼───┐┌▼──────┐┌──▼────┐
│      ││      │         │       │
│Search││Write │Editor   │Checker │
│Agent ││Agent ││Agent    │Agent   │
│      ││      ││        │       │
└──────┘└──────┘└────────┘└───────┘
    ▲      ▲      ▲         ▲
    │      │      │         │
    └──────┴──────┴─────────┘
        Results feed back
        to Coordinator
```

### Agent Specialization

**Researcher Agent:**
- Finds and summarizes information
- Identifies key facts
- Cites sources
- Good at: breadth, relevance, accuracy

**Writer Agent:**
- Transforms information into prose
- Maintains voice/tone
- Structures content logically
- Good at: clarity, flow, engagement

**Editor Agent:**
- Reviews for correctness
- Catches inconsistencies
- Suggests improvements
- Good at: quality, tone matching, polish

**Checker Agent:**
- Verifies facts
- Checks formatting
- Tests code snippets
- Good at: validation, error-catching

## Your Task

Implement `coordinateAgents(task: string): Promise<string>` that:

1. **Breaks down the task** into subtasks suitable for different specialists
2. **Dispatches to specialist agents**
   - Researcher: Gather information
   - Writer: Compose content
   - Editor: Polish and refine
3. **Gathers results** from each specialist
4. **Synthesizes a final output** that combines their work
5. **Returns the complete result**

## Implementation Guide

### Step 1: Parse and Decompose the Task

```ts
interface SubTask {
  type: "research" | "write" | "edit" | "check";
  description: string;
  context?: string;
}

async function decomposeTask(task: string): Promise<SubTask[]> {
  // Ask coordinator (cheap) to break down task
  const response = await forge.llm({
    prompt: `Break down this task into subtasks for specialists.
For each subtask, specify:
1. Type: research | write | edit | check
2. Description: What specifically to do
3. Context: Any key information

Task: ${task}

Return as JSON array: [{"type": "...", "description": "...", "context": "..."}]`,
    maxTokens: 300,
  });

  return JSON.parse(response.text);
}
```

### Step 2: Create Specialist Agents

```ts
// Researcher: Finds and summarizes information
async function researcherAgent(subtask: SubTask): Promise<string> {
  const response = await forge.llm({
    prompt: `You are a research specialist. 
Task: ${subtask.description}
Context: ${subtask.context || "None"}

Provide:
- Key facts and findings
- Source citations (if applicable)
- Summary of research`,
    maxTokens: 500,
  });
  return response.text;
}

// Writer: Transforms information into prose
async function writerAgent(research: string): Promise<string> {
  const response = await forge.llm({
    prompt: `You are a skilled writer. Transform this research into polished prose:

Research:
${research}

Write clearly, engagingly, and logically. Maintain good flow and structure.`,
    maxTokens: 800,
  });
  return response.text;
}

// Editor: Reviews and refines
async function editorAgent(draft: string): Promise<string> {
  const response = await forge.llm({
    prompt: `You are a professional editor. Review and improve this draft:

Draft:
${draft}

Improvements should focus on:
- Clarity and conciseness
- Grammar and style
- Logical flow
- Engaging tone

Return the edited version.`,
    maxTokens: 800,
  });
  return response.text;
}

// Checker: Validates and verifies
async function checkerAgent(content: string, task: string): Promise<{
  isValid: boolean;
  issues: string[];
  suggestions: string[];
}> {
  const response = await forge.llm({
    prompt: `You are a quality checker. Validate this content against the original task.

Original task: ${task}

Content:
${content}

Respond with JSON:
{
  "isValid": true/false,
  "issues": ["list of problems"],
  "suggestions": ["list of improvements"]
}`,
    maxTokens: 300,
  });
  return JSON.parse(response.text);
}
```

### Step 3: Orchestrate the Pipeline

```ts
export async function coordinateAgents(task: string): Promise<string> {
  try {
    // Step 1: Decompose task
    const subtasks = await decomposeTask(task);

    // Step 2: Dispatch to researchers
    const research = await Promise.all(
      subtasks
        .filter(st => st.type === "research")
        .map(st => researcherAgent(st))
    );

    // Combine research
    const combinedResearch = research.join("\n\n---\n\n");

    // Step 3: Dispatch to writers
    const draft = await writerAgent(combinedResearch);

    // Step 4: Dispatch to editors
    const edited = await editorAgent(draft);

    // Step 5: Validate with checker
    const check = await checkerAgent(edited, task);

    // If issues found, route back for fixing (optional loop)
    if (!check.isValid && check.suggestions.length > 0) {
      // Could loop here, but for this challenge, return as-is
      console.warn("Issues found:", check.issues);
    }

    return edited;
  } catch (error) {
    return `Error in multi-agent coordination: ${error}`;
  }
}
```

## Specialization Strategies

### Strategy 1: Domain Expertise

Agents specialize by domain:
```
Finance Task:
├── Financial Researcher (finds market data)
├── Financial Writer (explains in business terms)
├── Finance Editor (checks calculations)
└── Risk Checker (validates assumptions)
```

### Strategy 2: Task Stage

Agents specialize by stage in a pipeline:
```
Content Creation:
├── Brainstorm Agent (generates ideas)
├── Research Agent (finds information)
├── Write Agent (creates content)
├── Edit Agent (polishes)
└── Publish Agent (formats and publishes)
```

### Strategy 3: Capability

Agents specialize by capability:
```
Code Development:
├── Architect (designs solution)
├── Developer (writes code)
├── Tester (writes tests)
├── Reviewer (checks for bugs)
└── Optimizer (improves performance)
```

## Coordination Patterns

### Pattern 1: Sequential (This Challenge)
```
Step 1: Research → Step 2: Write → Step 3: Edit → Step 4: Validate
```
Use when: Steps must happen in order; each builds on previous.

### Pattern 2: Parallel
```
         ┌→ Agent A ┐
Task → ─┤→ Agent B ├→ Synthesize
         └→ Agent C ┘
```
Use when: Agents are independent; can run simultaneously.

### Pattern 3: Hierarchical
```
    High-level Coordinator
         ├─ Team 1 (Content)
         │   ├─ Researcher
         │   ├─ Writer
         │   └─ Editor
         └─ Team 2 (Technical)
             ├─ Architect
             ├─ Developer
             └─ Tester
```
Use when: Large problems need sub-coordination.

### Pattern 4: Feedback Loop
```
Research → Write → Review → Issues Found? ─Yes→ [back to Research]
                                  │
                                  No
                                  ↓
                                Final
```
Use when: Iteration improves quality; agents refine each other's work.

## Monitoring Multi-Agent Systems

```ts
interface AgentExecution {
  agent: string;
  input: string;
  output: string;
  tokens: number;
  latencyMs: number;
  timestamp: Date;
}

// Track all agent executions
const executions: AgentExecution[] = [];

// Example: Monitor handoff quality
const researchQuality = checkHandoffQuality(
  research_output,
  writer_input
);

// Example: Detect bottlenecks
const timeline = executions.map(e => ({
  agent: e.agent,
  start: e.timestamp,
  duration: e.latencyMs,
}));
const slowest = timeline.sort((a, b) => b.duration - a.duration)[0];
console.log(`Bottleneck: ${slowest.agent} took ${slowest.duration}ms`);
```

## Test Cases

1. **Simple task** → All stages execute; final output is complete
2. **Complex task** → Decomposes to multiple subtasks; coordinates properly
3. **Research-heavy** → Multiple researchers gather information; writer synthesizes
4. **Validation issues** → Checker finds problems; handled gracefully
5. **Specialist failure** → One agent errors; system handles gracefully
6. **Quality improvement** → Multi-agent output is better than single-agent
7. **Token budgeting** → Stays within budget across all agents

## Real-World Multi-Agent Systems

### AutoGen (Microsoft)
```python
from autogen import AssistantAgent, UserProxyAgent

# Create specialists
coder = AssistantAgent(
  name="coder",
  system_message="You are a software engineer..."
)

scientist = AssistantAgent(
  name="scientist",
  system_message="You are a data scientist..."
)

# Coordinate
user = UserProxyAgent("user")
user.initiate_chat(coder, message="Build a data pipeline")
```

### CrewAI
```python
from crewai import Agent, Task, Crew

researcher = Agent(
  role="Researcher",
  goal="Find relevant information",
  backstory="Expert researcher..."
)

writer = Agent(
  role="Writer",
  goal="Create engaging content",
  backstory="Skilled content creator..."
)

crew = Crew(agents=[researcher, writer])
crew.kickoff(inputs={"topic": "AI in 2024"})
```

### LangGraph (LangChain)
```python
from langgraph.graph import StateGraph

# Define state
graph = StateGraph(State)

# Add nodes (agents)
graph.add_node("researcher", researcher_agent)
graph.add_node("writer", writer_agent)
graph.add_node("editor", editor_agent)

# Define edges (flow)
graph.add_edge("researcher", "writer")
graph.add_edge("writer", "editor")

# Compile and run
compiled = graph.compile()
result = compiled.invoke({"task": "..."})
```

## Key Takeaways

1. **Specialization improves quality** — Each agent does one thing well
2. **Coordination is critical** — How agents connect determines output quality
3. **Handoff matters** — Quality of agent-to-agent communication is crucial
4. **Parallel execution saves time** — Run independent agents concurrently
5. **Feedback loops refine** — Iteration between agents improves results
6. **Scaling:** Go from single agent → coordinator + 2-3 specialists → teams of teams
7. **Cost trade-off** → Multiple agents > 1 agent (quality) but costs more
