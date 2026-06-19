# Claw Core

**Act 4 · Awakening (continued)**

Now build the core of **Claw**, the agentic coding assistant. It reads failing tests, reasons about why they failed, edits code, and repeats until tests pass.

## The Problem: Manual Debugging is Slow

Developers spend hours debugging:
1. Run tests → See failure
2. Read error message → Understand root cause
3. Edit code → Try a fix
4. Run tests again → Still failing?
5. Repeat (sometimes 10+ times)

Claw automates this loop. It's an AI pair programmer that:
- Reads test output and code
- Reasons about the failure
- Proposes a fix
- (In production: re-runs tests and loops)

## How Claw Works

### The Claw Loop (Production)
```
┌─────────────────────────────────┐
│ 1. Run tests → Get failures      │
├─────────────────────────────────┤
│ 2. Analyze failures              │
│    - Parse error messages        │
│    - Identify which test(s) fail │
│    - Understand root cause       │
├─────────────────────────────────┤
│ 3. Read relevant code            │
│    - Load the file being tested  │
│    - Understand the structure    │
├─────────────────────────────────┤
│ 4. Reason about the fix          │
│    - Why is the test failing?    │
│    - What code change fixes it?  │
├─────────────────────────────────┤
│ 5. Generate a fix                │
│    - Edit the code               │
│    - Ensure it compiles/runs     │
├─────────────────────────────────┤
│ 6. Run tests again               │
│    - Does it pass now?           │
│    - Did we break anything else? │
└─────────────────────────────────┘
        ↑ Loop back if still failing
```

### This Challenge
This challenge implements **steps 2-5** (one iteration). You'll receive:
- `code`: The current source code
- `testOutput`: The test failure message

You'll return:
- Fixed code

In production, Claw would loop until all tests pass.

## Your Task

Implement `clawFix(code: string, testOutput: string): Promise<string>` that:

1. **Analyzes the test failure** — understand what test failed and why
2. **Reasons about the code** — locate the bug in the provided code
3. **Proposes a fix** — identify the code change needed
4. **Returns the corrected code** — the fixed version (or explanation if unfixable)

## Implementation Guide

### Step 1: Parse Test Failures

Test output might look like:
```
Expected: "hello"
Received: "hello world"

Test failed: testGreeting()
Error: Assertion failed at line 42
```

Extract:
- Which test failed
- What was expected vs. actual
- Any error message/line number

```ts
function parseTestFailure(testOutput: string): {
  failedTest: string;
  expected: string;
  actual: string;
  reason: string;
} {
  // Extract key info from error message
  const testMatch = testOutput.match(/Test: (.+?)[\n\r]/);
  const expectedMatch = testOutput.match(/Expected: (.+?)[\n\r]/);
  const actualMatch = testOutput.match(/Received: (.+?)[\n\r]/);
  
  return {
    failedTest: testMatch?.[1] || "unknown",
    expected: expectedMatch?.[1] || "unknown",
    actual: actualMatch?.[1] || "unknown",
    reason: testOutput, // Full output for context
  };
}
```

### Step 2: Analyze the Code

Read the code and understand:
- What functions exist?
- What does the failing test call?
- Where might the bug be?

```ts
function analyzeCode(code: string, failedTest: string) {
  // Find the function being tested
  // If test is "testGreeting", look for "function greeting" or similar
  
  // Parse the code structure
  const functions = extractFunctions(code);
  const relevant = functions.find(f => 
    failedTest.toLowerCase().includes(f.name.toLowerCase())
  );
  
  return {
    relevantFunction: relevant,
    codeStructure: functions,
  };
}
```

### Step 3: Ask the Model to Reason & Fix

Use the LLM to reason about the fix:

```ts
async function askForFix(
  code: string,
  testOutput: string,
  failedTest: string
): Promise<string> {
  const systemPrompt = `You are Claw, an expert code debugger. 
You are given:
1. Source code
2. A test failure

Your task:
1. Analyze why the test is failing
2. Identify the bug in the code
3. Return the CORRECTED CODE (only the fixed code, no explanation)

Rules:
- Return ONLY valid, executable code
- Don't change function signatures
- Don't add new functions (unless absolutely needed)
- Make the minimal fix necessary`;

  const prompt = `
Test that failed: ${failedTest}
Test output: ${testOutput}

Code to fix:
\`\`\`
${code}
\`\`\`

Return the corrected code:`;

  const response = await forge.llm({
    system: systemPrompt,
    prompt,
    maxTokens: 1000,
  });

  return response.text;
}
```

### Step 4: Validate the Fix

Check that the returned code is valid:

```ts
function validateFix(originalCode: string, fixedCode: string): boolean {
  // Check 1: Code is not empty
  if (!fixedCode || fixedCode.trim().length === 0) {
    return false;
  }
  
  // Check 2: Code isn't identical (something changed)
  if (fixedCode.trim() === originalCode.trim()) {
    return false;
  }
  
  // Check 3: Basic syntax validation
  try {
    // If TypeScript: check for obvious syntax errors
    if (fixedCode.includes("function") || fixedCode.includes("const")) {
      // At minimum, check for balanced braces
      const openBraces = (fixedCode.match(/{/g) || []).length;
      const closeBraces = (fixedCode.match(/}/g) || []).length;
      if (openBraces !== closeBraces) {
        return false;
      }
    }
  } catch {
    return false;
  }
  
  return true;
}
```

### Step 5: Return the Fixed Code

```ts
export async function clawFix(
  code: string,
  testOutput: string
): Promise<string> {
  try {
    // Parse what went wrong
    const failure = parseTestFailure(testOutput);
    
    // Ask LLM to fix it
    const fixedCode = await askForFix(code, testOutput, failure.failedTest);
    
    // Validate the fix
    if (validateFix(code, fixedCode)) {
      return fixedCode;
    } else {
      return `Error: Could not generate valid fix.\nOriginal code returned.\n\n${code}`;
    }
  } catch (error) {
    return `Error during fix: ${error}\n\nOriginal code:\n${code}`;
  }
}
```

## Common Bug Types Claw Encounters

### Type 1: Off-by-One Errors
```ts
// Bug
function getLastElement(arr) {
  return arr[arr.length]; // ← Should be arr.length - 1
}

// Test failure: Expected "apple", got "undefined"
// Fix: Change arr.length to arr.length - 1
```

### Type 2: Logic Errors
```ts
// Bug
function isEven(n) {
  return n % 2 === 1; // ← Should be === 0
}

// Test failure: isEven(2) should be true, got false
// Fix: Change === 1 to === 0
```

### Type 3: Missing Returns
```ts
// Bug
function double(n) {
  const result = n * 2;
  // ← Missing return statement
}

// Test failure: Expected 20, got undefined
// Fix: Add "return result;"
```

### Type 4: Null/Undefined Handling
```ts
// Bug
function getUser(id) {
  const user = database.find(id);
  return user.name; // ← May crash if user is null
}

// Test failure: Cannot read property 'name' of null
// Fix: Add null check
```

### Type 5: String/Number Type Confusion
```ts
// Bug
function add(a, b) {
  return a + b; // ← Concatenates strings instead of adding
}

// Test: add(1, 2) should be 3, got "12"
// Fix: Convert to numbers or use parseInt
```

## Test Cases

1. **Off-by-one:** Array access is wrong by one index
2. **Wrong operator:** Using === instead of ==, or % instead of /
3. **Logic reversal:** Condition is backwards (< instead of >)
4. **Missing null check:** Code crashes when input is null
5. **Type mismatch:** Function returns string but test expects number
6. **Missing return:** Function calculates value but doesn't return it
7. **Unfixable:** Bug requires architectural change (beyond single function)

## Real-World Code Fixing Agents

### GitHub Copilot's Explanation Feature
```
Error: TypeError: Cannot read property 'name' of undefined
→ Copilot explains what went wrong and suggests fixes
```

### Stack Overflow Assistant
```
Problem: My function returns undefined
AI: Check if your function has a return statement
AI: Check if conditions are preventing the return
AI: Check if the value is being set before returning
```

### Anthropic's Claude with `error_mode: "exception"`
```python
response = client.messages.create(
  model="claude-3-5-sonnet",
  tools=[{"name": "run_tests", "description": "Run test suite"}],
)
# Claude sees test failures and iterates to fix
```

## Budget Optimization

- **Token usage:** ~500-1000 tokens to analyze and fix code
- **Latency:** Typically < 5 seconds for one iteration
- **Prompt engineering:** Be specific about what failed to get better fixes

**Budget for this challenge:** ≤ 4000 tokens, ≤ 15000 ms

## Key Takeaways

1. **Parse failures carefully** — understand what the test expected vs. got
2. **Provide context** — give the model both code and error message
3. **Ask for minimal fixes** — don't rewrite the whole function
4. **Validate output** — check that returned code is valid
5. **Iteration matters** — one fix may not solve everything (production loops)
6. **Explain reasoning** — help the model understand the root cause
7. **Safety first** — don't execute untrusted code suggestions
