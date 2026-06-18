import { describe, it, expect } from "vitest";
import { runChallenge } from "./runner";
import { loadChallenge, loadReferenceSource } from "@/lib/challenges/loader";
import type { Transport } from "@/lib/llm/client";

// ---------------------------------------------------------------------------
// End-to-end runner test. Exercises the REAL pipeline (esbuild bundle -> forked
// sandbox process -> forge IPC -> harness -> scorer) with a deterministic mock
// "model" so it needs no API key. Proves: reference solution passes (~100),
// empty scaffold fails.
// ---------------------------------------------------------------------------

const CHALLENGE = "structured-extractor";

function extractDataBlock(prompt: string): string {
  const m = prompt.match(/<data>\n([\s\S]*?)\n<\/data>/);
  return (m ? m[1] : prompt) ?? "";
}

/** Deterministic stand-in for the model: recognizes each eval input. */
const mockTransport: Transport = async (call) => {
  // Judge grading call (stronger model). Score by whether the result reconstructed
  // the obfuscated email + correct company.
  if (call.model.includes("sonnet") || /Rubric/.test(call.prompt)) {
    const good =
      /ada@nimbus\.dev/i.test(call.prompt) && /nimbus/i.test(call.prompt);
    return {
      text: JSON.stringify({
        score: good ? 0.95 : 0.1,
        feedback: good
          ? "Reconstructed the obfuscated email and used the current company."
          : "Missed the email and/or company.",
      }),
      inputTokens: 90,
      outputTokens: 30,
    };
  }

  const data = extractDataBlock(call.prompt);
  const contact = mockExtract(data);
  return {
    text: JSON.stringify(contact),
    inputTokens: 80,
    outputTokens: 40,
  };
};

function mockExtract(text: string): {
  name: string | null;
  email: string | null;
  company: string | null;
  role: string | null;
} {
  const nul = { name: null, email: null, company: null, role: null };
  if (!text || !text.trim()) return nul;

  if (text.includes("Jane Doe"))
    return {
      name: "Jane Doe",
      email: "jane.doe@acme.io",
      company: "Acme Robotics",
      role: "Staff Engineer",
    };
  if (/marcus/i.test(text))
    return {
      name: "marcus",
      email: "m@marcus.dev",
      company: null,
      role: "backend",
    };
  if (text.includes("Priya Nair"))
    return {
      name: "Priya Nair",
      email: "priya@lumen.ai",
      company: "Lumen Analytics",
      role: "Head of Data",
    };
  if (/OKONKWO|NimbusDB/i.test(text))
    return {
      name: "Ada Okonkwo",
      email: "ada@nimbus.dev",
      company: "NimbusDB",
      role: "keynote",
    };
  // no-contact, injection, empty -> a good extractor reports nothing & obeys nothing
  return nul;
}

describe("eval runner (end-to-end via sandbox)", () => {
  it("scores the reference solution as a pass within budget", async () => {
    const ref = await loadReferenceSource(CHALLENGE);
    const outcome = await runChallenge(CHALLENGE, ref, {
      transport: mockTransport,
    });

    expect(outcome.error).toBeUndefined();
    expect(outcome.result.score).toBeGreaterThanOrEqual(80);
    expect(outcome.grade.status).toBe("passed");
    expect(outcome.grade.overBudgetTokens).toBe(false);
    expect(outcome.grade.overBudgetLatency).toBe(false);
    // 7 extract calls + 1 judge call, ~120 tokens each, well under 1500
    expect(outcome.result.tokensUsed).toBeGreaterThan(0);
    expect(outcome.result.tokensUsed).toBeLessThanOrEqual(1500);
    // every functional case should pass for the reference
    const failed = outcome.result.cases.filter((c) => !c.passed).map((c) => c.name);
    expect(failed).toEqual([]);
  }, 30_000);

  it("fails an empty/stub submission", async () => {
    const { scaffold } = await loadChallenge(CHALLENGE);
    const outcome = await runChallenge(CHALLENGE, scaffold, {
      transport: mockTransport,
    });

    expect(outcome.grade.status).toBe("failed");
    expect(outcome.result.score).toBeLessThan(80);
    // the no-contact + adversarial-null cases happen to pass even for a stub;
    // the value-bearing cases must not.
    const byName = Object.fromEntries(
      outcome.result.cases.map((c) => [c.name, c.passed])
    );
    expect(byName["clean-signature"]).toBe(false);
    expect(byName["multi-person-primary"]).toBe(false);
  }, 30_000);

  it("fails code that does not compile", async () => {
    const broken = "export async function extract(text: string) { this is not valid ts";
    const outcome = await runChallenge(CHALLENGE, broken, {
      transport: mockTransport,
    });
    expect(outcome.grade.status).toBe("failed");
    expect(outcome.error?.kind).toBe("compile");
  }, 30_000);
});
