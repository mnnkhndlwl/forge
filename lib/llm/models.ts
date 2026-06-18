// Single source of truth for model selection. Do not hardcode model strings
// elsewhere — import from here.
//
// DECISION: model ids verified against current Anthropic naming:
//   practice/tutor  -> claude-haiku-4-5 (cheap, fast; in-game runs)
//   judge/grading   -> claude-sonnet-4-6 (stronger; rubric scoring)
// Override per-env via MODEL_PRACTICE / MODEL_JUDGE if needed.

export const MODELS = {
  practice: process.env.MODEL_PRACTICE ?? "claude-haiku-4-5",
  judge: process.env.MODEL_JUDGE ?? "claude-sonnet-4-6",
} as const;

export type LLMRole = keyof typeof MODELS;

export function modelFor(role: LLMRole | undefined): string {
  return MODELS[role ?? "practice"];
}
