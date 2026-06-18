import { describe, it, expect, vi } from "vitest";
import {
  MeteredLLM,
  BudgetExceededError,
  type Transport,
} from "./client";

/** A transport that returns fixed token counts, recording each call. */
function fakeTransport(
  pairs: { input: number; output: number; text?: string }[]
): { transport: Transport; calls: { model: string; maxTokens: number }[] } {
  const calls: { model: string; maxTokens: number }[] = [];
  let i = 0;
  const transport: Transport = async (call) => {
    calls.push({ model: call.model, maxTokens: call.maxTokens });
    const p = pairs[Math.min(i, pairs.length - 1)];
    i += 1;
    return {
      text: p?.text ?? "ok",
      inputTokens: p?.input ?? 0,
      outputTokens: p?.output ?? 0,
    };
  };
  return { transport, calls };
}

describe("MeteredLLM token counting", () => {
  it("sums input+output tokens per call and accumulates", async () => {
    const { transport } = fakeTransport([
      { input: 100, output: 50 },
      { input: 200, output: 25 },
    ]);
    const llm = new MeteredLLM({ transport });

    const r1 = await llm.complete({ prompt: "a" });
    expect(r1.tokens).toBe(150);
    expect(llm.tokensUsed).toBe(150);

    const r2 = await llm.complete({ prompt: "b" });
    expect(r2.tokens).toBe(225);
    expect(llm.tokensUsed).toBe(375);
    expect(llm.callCount).toBe(2);
  });

  it("selects the judge model when role=judge, practice otherwise", async () => {
    const { transport, calls } = fakeTransport([{ input: 1, output: 1 }]);
    const llm = new MeteredLLM({ transport });
    await llm.complete({ prompt: "x" });
    await llm.complete({ prompt: "y", role: "judge" });
    expect(calls[0]?.model).toMatch(/haiku/);
    expect(calls[1]?.model).toMatch(/sonnet/);
  });

  it("passes through maxTokens and applies the default when omitted", async () => {
    const { transport, calls } = fakeTransport([{ input: 1, output: 1 }]);
    const llm = new MeteredLLM({ transport, defaultMaxTokens: 512 });
    await llm.complete({ prompt: "x", maxTokens: 99 });
    await llm.complete({ prompt: "y" });
    expect(calls[0]?.maxTokens).toBe(99);
    expect(calls[1]?.maxTokens).toBe(512);
  });

  it("throws BudgetExceededError once the hard cap is crossed", async () => {
    const { transport } = fakeTransport([
      { input: 600, output: 600 }, // 1200
      { input: 600, output: 600 }, // 2400 -> over 2000 cap
    ]);
    const llm = new MeteredLLM({ transport, hardCapTokens: 2000 });
    await llm.complete({ prompt: "a" }); // 1200, fine
    await expect(llm.complete({ prompt: "b" })).rejects.toBeInstanceOf(
      BudgetExceededError
    );
    // tokens still counted up to the breach
    expect(llm.tokensUsed).toBe(2400);
  });

  it("refuses a new call when already at/over the cap (no transport hit)", async () => {
    const { transport, calls } = fakeTransport([{ input: 3000, output: 0 }]);
    const llm = new MeteredLLM({ transport, hardCapTokens: 2000 });
    await expect(llm.complete({ prompt: "a" })).rejects.toBeInstanceOf(
      BudgetExceededError
    );
    // already over after first; a second attempt must short-circuit
    const before = calls.length;
    await expect(llm.complete({ prompt: "b" })).rejects.toBeInstanceOf(
      BudgetExceededError
    );
    expect(calls.length).toBe(before); // no extra transport call
  });

  it("toForge() exposes llm + a log collector", async () => {
    const { transport } = fakeTransport([{ input: 10, output: 10 }]);
    const llm = new MeteredLLM({ transport });
    const forge = llm.toForge();
    const r = await forge.llm({ prompt: "hey" });
    expect(r.tokens).toBe(20);
    forge.log("hello", { a: 1 });
    expect(llm.logs[0]).toBe('hello {"a":1}');
  });
});
