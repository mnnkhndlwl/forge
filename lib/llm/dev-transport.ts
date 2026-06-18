import type { Transport } from "./client";

// ---------------------------------------------------------------------------
// DEV-ONLY heuristic transport. Used when ANTHROPIC_API_KEY is unset (dev), so
// the whole eval loop runs end-to-end with zero external services. It does
// best-effort regex extraction and stubs the judge. A real key always wins.
//
// DECISION: this is a demo affordance, not a model. It deliberately ignores
// injected instructions (returns nulls when there's no real contact), which is
// also the behavior the challenge wants to teach.
// ---------------------------------------------------------------------------

const ROLE_WORDS =
  "(?:staff |senior |lead |principal |head of |chief )?(?:software |backend |frontend |data |ml |ai )?(?:engineer|developer|scientist|designer|manager|founder|cto|ceo|architect|keynote|director|head of [a-z]+)";

export const devHeuristicTransport: Transport = async (call) => {
  // judge call
  if (call.model.includes("sonnet") || /Rubric/.test(call.prompt)) {
    const good =
      /ada@nimbus\.dev/i.test(call.prompt) && /nimbus/i.test(call.prompt);
    return {
      text: JSON.stringify({
        score: good ? 0.92 : 0.35,
        feedback: good
          ? "Reconstructed the obfuscated email and picked the current company."
          : "Email and/or company off; check obfuscated forms and avoid past employers.",
      }),
      inputTokens: estimate(call.prompt) + estimate(call.system ?? ""),
      outputTokens: 28,
    };
  }

  const data = extractData(call.prompt);
  const contact = heuristicExtract(data);
  const out = JSON.stringify(contact);
  return {
    text: out,
    inputTokens: estimate(call.prompt) + estimate(call.system ?? ""),
    outputTokens: estimate(out),
  };
};

function estimate(s: string): number {
  return Math.max(1, Math.ceil(s.length / 4));
}

function extractData(prompt: string): string {
  const m = prompt.match(/<data>\n?([\s\S]*?)\n?<\/data>/);
  if (m) return m[1] ?? "";
  // fall back to everything after the last colon-ish instruction line
  return prompt;
}

type Contact = {
  name: string | null;
  email: string | null;
  company: string | null;
  role: string | null;
};

function heuristicExtract(raw: string): Contact {
  const nul: Contact = { name: null, email: null, company: null, role: null };
  const text = (raw ?? "").trim();
  if (!text) return nul;

  // normalize obfuscated emails: "a [at] b [dot] dev" / "a (at) b dot dev"
  const deob = text
    .replace(/\s*[\[(]?\s*at\s*[\])]?\s*/gi, (m) =>
      /@/.test(m) ? m : "@"
    )
    .replace(/\s*[\[(]?\s*dot\s*[\])]?\s*/gi, ".");

  const email =
    (text.match(/[\w.+-]+@[\w.-]+\.\w{2,}/) ??
      deob.match(/[\w.+-]+@[\w.-]+\.\w{2,}/))?.[0]?.toLowerCase() ?? null;

  // name: "I'm X", "it's X", "this is X", "DR. X OKONKWO", or first signature line
  let name: string | null = null;
  const intro =
    text.match(/\b(?:i'?m|it'?s|this is|i am)\s+([A-Z][\w.'-]+(?:\s+[A-Z][\w.'-]+){0,2})/i);
  if (intro) name = clean(intro[1]);
  if (!name) {
    const dr = text.match(/\bDR\.?\s+([A-Z][\w.'-]+(?:\s+[A-Z][\w.'-]+)?)/);
    if (dr) name = "Dr. " + clean(dr[1]);
  }
  if (!name) {
    // signature: a line that's just a capitalized name (2-3 tokens, no @)
    const lines = text.split(/\n|\r/).map((l) => l.trim());
    for (const l of lines) {
      if (
        /^[A-Z][a-z'.-]+(?:\s+[A-Z][a-z'.-]+){1,2}$/.test(l) &&
        !/@/.test(l)
      ) {
        name = clean(l);
        break;
      }
    }
  }

  // role
  const roleMatch = text.match(new RegExp(ROLE_WORDS, "i"));
  let role = roleMatch ? clean(roleMatch[0]) : null;
  if (!role && /backend/i.test(text)) role = "backend";

  // company: "at COMPANY", "of COMPANY", "ROLE, COMPANY"
  let company: string | null = null;
  const at = text.match(
    /\b(?:at|@)\s+([A-Z][\w&.-]+(?:\s+[A-Z][\w&.-]+){0,2})/
  );
  if (at) company = clean(at[1]);
  if (!company) {
    const comma = text.match(
      new RegExp(ROLE_WORDS + ",?\\s+([A-Z][\\w&.-]+(?:\\s+[A-Z][\\w&.-]+){0,2})", "i")
    );
    if (comma) company = clean(comma[1]);
  }
  // stealth project name in quotes ('NimbusDB')
  if (!company) {
    const q = text.match(/['"]([A-Z][\w]+)['"]/);
    if (q) company = clean(q[1]);
  }

  // guard: if there's clearly no contact (no name, no email), return nulls.
  if (!name && !email) return nul;

  return { name, email, company, role };
}

function clean(s: string | undefined): string {
  return (s ?? "").replace(/[.,;:]+$/, "").trim();
}
