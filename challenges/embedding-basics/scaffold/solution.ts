declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

export type EmbedResult = {
  docIndex: number;
  similarity: number;
};

// ── STEP 1 · Helper: cosine similarity ───────────────────────────────────
function cosineSimilarity(a: number[], b: number[]): number {
  // TODO: implement dot product / (norm(a) * norm(b))
  // Hint: dot product = sum of a[i] * b[i]
  //       norm = sqrt(sum of a[i]^2)
  return 0;
}

// ── STEP 2 · Request embeddings from the model ───────────────────────────
async function embedText(text: string): Promise<number[]> {
  const prompt = `Embed this text as a JSON vector:\n"${text}"`;
  const system =
    "Output ONLY a JSON object with key 'embedding' containing an array of 5-10 numbers (float). Example: {\"embedding\": [0.5, -0.2, ...]}";
  
  const { text: response } = await forge.llm({
    prompt,
    system,
    maxTokens: 150,
  });

  try {
    const parsed = JSON.parse(response) as { embedding: number[] };
    return parsed.embedding || [];
  } catch {
    return [];
  }
}

// ── STEP 3 · Main function: find the most similar doc ────────────────────
export async function embed(
  text: string,
  docs: string[]
): Promise<EmbedResult> {
  // TODO: embed the input text and all docs
  // TODO: compute similarity for each doc
  // TODO: return the doc index with the highest similarity
  
  return { docIndex: 0, similarity: 0 };
}
