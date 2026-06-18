# Eval Gate

**Act 5 · Prod War**

Your agents are working. Now build the eval harness that guards against regressions.
Write test cases that catch edge cases and ensure your agent stays reliable as you
iterate.

## Your task

Implement `buildEvals(): Promise<{ testCount: number; passRate: number }>` that
creates a suite of eval cases:

1. **Happy path**: agent solves the normal case
2. **Edge cases**: empty input, very long input, special characters
3. **Adversarial**: malicious input, contradictory requests

Return the count of tests and the pass rate.
