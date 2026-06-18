declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

// Reuse from Act 2.1
function cosineSimilarity(a: number[], b: number[]): number {
  const dot = a.reduce((sum, x, i) => sum + x * b[i], 0);
  const normA = Math.sqrt(a.reduce((sum, x) => sum + x * x, 0));
  const normB = Math.sqrt(b.reduce((sum, x) => sum + x * x, 0));
  return normA && normB ? dot / (normA * normB) : 0;
}

async function embedText(text: string): Promise<number[]> {
  const prompt = `Embed this text as a JSON vector:\n"${text}"`;
  const { text: response } = await forge.llm({
    prompt,
    system:
      "Output ONLY a JSON object with key 'embedding' containing an array of 5-10 numbers.",
    maxTokens: 150,
  });
  try {
    return (JSON.parse(response) as { embedding: number[] }).embedding || [];
  } catch {
    return [];
  }
}

export async function retrieveAugment(
  question: string,
  docs: string[]
): Promise<string> {
  // ── STEP 1 · Embed the question and docs ──────────────────────────────
  const questionVec = await embedText(question);
  const docVecs = await Promise.all(docs.map((d) => embedText(d)));

  // ── STEP 2 · Find the top 2 docs by similarity ────────────────────────
  const similarities = docVecs.map((v, i) => ({
    index: i,
    similarity: cosineSimilarity(questionVec, v),
  }));
  const top2 = similarities
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 2);

  // ── STEP 3 · Augment the prompt with retrieved docs ──────────────────
  const retrievedDocs = top2
    .map((t) => `[Doc ${t.index}] ${docs[t.index]}`)
    .join("\n\n");

  const system =
    "You are a helpful assistant. Answer the question using ONLY the provided documents. If the answer is not in the documents, say 'Not found in documents.'";

  const prompt = `Documents:\n${retrievedDocs}\n\nQuestion: ${question}`;

  // ── STEP 4 · Call the model and return its answer ──────────────────────
  const { text } = await forge.llm({
    prompt,
    system,
    maxTokens: 300,
  });

  return text;
}
