# Claw Core

**Act 4 · Awakening (continued)**

Now build the core of **Claw**, the agentic coding assistant. It reads failing
tests, reasons about why they failed, edits code, and repeats until tests pass.

## Your task

Implement `clawFix(code: string, testOutput: string): Promise<string>` that:

1. Analyzes the test failure
2. Reasons about what's wrong
3. Proposes a code fix
4. Returns the corrected code

This is one iteration of the Claw loop. In a real system, Claw would run tests,
parse failures, and loop until green. Here you're implementing one cycle.
