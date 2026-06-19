# Embedding Basics

**Act 2 · The Index**

You've learned to talk to the model. Now teach it to understand *meaning*. Embeddings convert text into vectors where similar ideas live close together. This is the foundation of semantic search, RAG, and knowledge retrieval systems.

## The Problem

Traditional keyword search is brittle. A user searching for "vehicle" won't find results about "cars" or "automobiles," even though the meaning is identical. Embeddings solve this by representing meaning as dense vectors in high-dimensional space, where semantically similar texts are mathematically close to each other.

## How Embeddings Work

### Conceptual Foundation

An embedding is a numerical representation of text — typically a vector of 384 to 3072 dimensions (depending on the model). Each dimension captures different semantic features:
- Some dimensions might capture topic (science vs. sports)
- Others might capture sentiment (positive vs. negative)
- Still others capture entity types, relationships, or abstract concepts

**Key insight:** Two embeddings with high cosine similarity represent texts that discuss similar concepts, regardless of exact wording. "The car is red" and "A crimson automobile" have high cosine similarity even though they share few words.

### Cosine Similarity

Cosine similarity measures the angle between two vectors:

```
cos(θ) = (a · b) / (||a|| × ||b||)
```

Where:
- `a · b` is the dot product: sum of element-wise products
- `||a||` is the L2 norm (Euclidean length): `sqrt(sum(a² for each element))`
- Result ranges from -1 (opposite direction) to 1 (identical direction)
- In practice, for embeddings, most similarities are in the 0-1 range

**Why cosine instead of Euclidean distance?** Cosine similarity is scale-invariant and direction-dependent, making it ideal for comparing directions of high-dimensional vectors. The magnitude doesn't matter as much as the angle.

### Real-World Embedding Models

In production, you'd use specialized embedding models:
- **OpenAI's text-embedding-3-small**: 1536 dimensions, fast and cheap
- **Anthropic's Claude embeddings**: Part of the API, integrated with LLM reasoning
- **Open-source (Sentence Transformers)**: Self-hosted, no API cost
- **Pinecone/Milvus**: Managed vector databases with built-in similarity search

For this challenge, we'll have the LLM generate embedding vectors as JSON (a learning hack to keep you focused on the algorithm without setting up a real embedding service).

## Your Task

Implement:
```ts
export async function embed(
  text: string, 
  docs: string[]
): Promise<{ docIndex: number, similarity: number }>
```

**Requirements:**
1. Use the metered LLM to generate embedding vectors for the input `text` and each doc
2. Implement cosine similarity calculation
3. Compare the input embedding to each doc embedding
4. Return the index of the **most similar doc** and its similarity score

## Step-by-Step Approach

### Step 1: Request Embeddings from the Model

Ask the model to embed text as a JSON array:

```ts
const response = await forge.llm({
  prompt: `Convert the following text to a semantic embedding (an array of 100 numbers between -1 and 1 representing semantic meaning):\n\n"${text}"\n\nReturn ONLY a valid JSON array, nothing else.`,
  maxTokens: 200,
});
```

Parse the response:
```ts
const embedding = JSON.parse(response.text);
if (!Array.isArray(embedding) || embedding.length === 0) {
  throw new Error('Invalid embedding format');
}
```

**Pro tip:** Keep embeddings small (50-256 dimensions) for budget efficiency.

### Step 2: Batch Embed Documents

For efficiency, consider batching multiple docs in a single LLM call:

```ts
const docText = docs.map((doc, i) => `${i}: ${doc}`).join('\n\n---\n\n');
const response = await forge.llm({
  prompt: `Embed each of these documents as a semantic vector (array of 100 numbers):
${docText}

Return a JSON object: { "0": [...], "1": [...], ... }`,
  maxTokens: 400,
});
const docEmbeddings = JSON.parse(response.text);
```

This is more token-efficient than one call per document.

### Step 3: Implement Cosine Similarity

```ts
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('Length mismatch');
  
  // Dot product: sum of element-wise products
  let dotProduct = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
  }
  
  // Norms (Euclidean lengths)
  let normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);
  
  // Avoid division by zero
  if (normA === 0 || normB === 0) return 0;
  
  return dotProduct / (normA * normB);
}
```

### Step 4: Find the Maximum

```ts
let maxSimilarity = -Infinity;
let maxIndex = 0;

for (let i = 0; i < docEmbeddings.length; i++) {
  const sim = cosineSimilarity(textEmbedding, docEmbeddings[i]);
  if (sim > maxSimilarity) {
    maxSimilarity = sim;
    maxIndex = i;
  }
}

return { docIndex: maxIndex, similarity: maxSimilarity };
```

## Common Pitfalls

1. **Floating-point precision:** Always round similarity scores consistently (e.g., to 4 decimal places for comparison).
2. **Dimension mismatch:** If batching, ensure all embeddings have the same dimensionality.
3. **JSON parsing errors:** Always validate parsed JSON before using it.
4. **Zero norms:** A vector with all zeros or near-zero magnitude causes division by zero — handle gracefully.
5. **Empty documents:** Filter empty docs or treat them as having near-zero similarity.

## Budget Optimization

- **Token usage:** Batching multiple documents saves tokens (one LLM call vs. N calls).
- **Embedding dimensions:** Smaller embeddings (64-128) are cheaper than large ones (2048+) with minimal semantic loss.
- **Model choice:** Use `claude-haiku` for embeddings to stay within budget (about 1-2 tokens per embedding).
- **Latency:** LLM calls are your bottleneck; minimize the number of calls.

**Budget for this challenge:** ≤ 2000 tokens, ≤ 10000 ms

## Test Cases You'll Face

1. **Exact match:** Query exactly matches one doc (similarity near 1.0)
2. **Semantic similarity:** Query paraphrases one doc but uses different words (similarity 0.7-0.95)
3. **No strong match:** Query is vague; all docs have moderate similarity (0.4-0.6 range)
4. **Multiple similar docs:** Several docs are equally similar; pick the first one by index
5. **Edge cases:** Very short queries, very long docs, or special characters
6. **Empty or minimal docs:** Some docs might be empty strings; handle gracefully

## Real-World Context

In production RAG systems:
- **Chroma, Pinecone, Weaviate** use specialized vector databases that index millions of embeddings and return top-K results in milliseconds
- **Similarity threshold:** Real systems often filter to similarity > 0.7 to ensure relevance
- **Re-ranking:** Top results are often re-ranked by a smaller LLM for quality
- **Hybrid search:** Combine embedding similarity with keyword search for robustness

## Key Takeaways

- Embeddings capture semantic meaning as vectors
- Cosine similarity measures semantic relatedness
- Batch operations to save tokens and latency
- Handle edge cases (empty docs, dimension mismatches, zero norms)
- Optimize embedding dimensions for your budget
