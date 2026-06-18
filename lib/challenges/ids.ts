// Central registry of challenge ids so seed, loader, and routes agree.
export const CHALLENGE_IDS = {
  structuredExtractor: "structured-extractor",
} as const;

export type ChallengeId = (typeof CHALLENGE_IDS)[keyof typeof CHALLENGE_IDS];
