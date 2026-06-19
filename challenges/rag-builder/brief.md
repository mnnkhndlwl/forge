# RAG Builder

**Act 2 · The Index (continued)**

Now that you can embed text and find similar documents, build the complete retrieval-augmented generation (RAG) pipeline: retrieve relevant context and augment the model's prompt with it so it can answer questions grounded in your documents.

## The RAG Architecture

RAG solves a fundamental LLM limitation: **knowledge cutoff**. A model trained on data until April 2024 can't answer questions about events after that date, nor can it access your proprietary documents, customer data, or private knowledge bases.

RAG bridges this gap:
1. **Retrieval**: Use embeddings to find documents relevant to the user's question
2. **Augmentation**: Paste those documents into the prompt as context
3. **Generation**: Let the model answer using the provided context

The result is grounded, accurate answers backed by your actual data.

## Why RAG Matters

### Accuracy
Without RAG, the model might hallucinate or give outdated information. With RAG, it answers based on your documents.

**Example:**
- **Without RAG:** Q: "What are our Q3 2024 revenue targets?" → Model guesses (wrong)
- **With RAG:** Same question → Retrieves internal memo → Answers accurately

### Cost Efficiency
You don't need expensive fine-tuning. RAG uses a base model and adds context dynamically. This is 10-100x cheaper than fine-tuning while being nearly as accurate.

### Flexibility
Update your documents without retraining the model. New policies, pricing, or product info appear immediately.

## The RAG Pipeline: Step by Step

### Step 1: Retrieve Relevant Documents

Use embeddings to find documents related to the question:

```ts
const questionEmbedding = await getEmbedding(question);
const similarities = docs.map((doc, idx) => ({
  idx,
  doc,
  similarity: cosineSimilarity(questionEmbedding, getEmbedding(doc)),
}));
similarities.sort((a, b) => b.similarity - a.similarity);
const topDocs = similarities.slice(0, 2);
```

**Key decision:** Why retrieve the top 2, not top 1?
- **Top 1 alone:** Risk missing context if the question spans multiple documents
- **Top 2:** Covers most cases while staying within budget
- **Top K (general):** In production, K ranges from 3-5; we use 2 for this challenge

### Step 2: Format Context for the Model

Combine your retrieved docs into a context block:

```ts
const context = topDocs
  .map((item, idx) => `[Document ${idx + 1}]\n${item.doc}`)
  .join('\n\n');
```

Include metadata (document number, source, relevance) to help the model track where information comes from.

### Step 3: Craft the Augmented Prompt

Write a system prompt that:
1. Tells the model its role
2. Provides the retrieved documents
3. Instructs it to use only those documents
4. Asks for citations

**Example:**

```ts
const systemPrompt = `You are a helpful assistant answering questions based on provided documents. 
Use only the information in the documents below. If the answer is not in the documents, say "I cannot find this information in the provided documents."

Always cite which document(s) you used.

Documents:
${context}`;

const response = await forge.llm({
  system: systemPrompt,
  prompt: question,
  maxTokens: 300,
});
```

### Step 4: Return the Answer

```ts
return response.text;
```

## Common RAG Patterns

### Pattern 1: Simple RAG (This Challenge)
Retrieve documents → Paste in prompt → Ask model to answer

Pros: Simple, fast, cheap
Cons: Limited to document size (prompt context limit)

### Pattern 2: Hierarchical RAG
Retrieve documents → Summarize each → Ask model which are relevant → Deep dive into those

Pros: Better relevance filtering
Cons: Extra LLM calls, higher cost

### Pattern 3: Multi-Query RAG
Rephrase the question multiple ways → Retrieve with each → Combine results

Pros: Better coverage
Cons: 3-5x more embedding calls

### Pattern 4: Re-ranking RAG
Retrieve top 10 → Re-rank with a smaller LLM → Use top 2-3

Pros: Higher precision
Cons: Extra LLM call

## Implementation Details

### Handling Embedding Batching

For efficiency, batch your embedding calls:

```ts
async function getEmbeddings(texts: string[]) {
  const prompt = `Return embeddings as JSON object {"0": [...], "1": [...]}:\n\n${
    texts.map((t, i) => `${i}: ${t}`).join('\n\n---\n\n')
  }`;
  
  const response = await forge.llm({
    prompt,
    maxTokens: 400,
  });
  
  return JSON.parse(response.text);
}

// Use for all embeds at once
const embeddings = await getEmbeddings([question, ...docs]);
```

### Fallback When Documents Are Unhelpful

If similarity scores are very low (< 0.3), consider:
- Returning a generic "not found" message
- Using a keyword search fallback
- Asking the user to clarify

```ts
if (topDocs[0].similarity < 0.3) {
  return "I cannot find relevant information about this topic in the provided documents.";
}
```

### Handling Long Documents

If your docs are very long:
- Chunk them into smaller pieces (200-500 tokens each)
- Embed and retrieve chunks, not full docs
- Reconstruct context from multiple chunks

## Citation Best Practices

Always cite where information comes from:

**Good:**
> "Our Q3 revenue target is $50M (Document 1: Financial Plan)."

**Bad:**
> "Our Q3 revenue target is $50M." ← Where did this come from?

This prevents hallucination detection failures and builds user trust.

## Budget Optimization

**Token usage breakdown for RAG:**
- Embeddings: ~5-10 tokens per document (small model)
- Context in prompt: ~0.5-1 token per word of context
- Model response: 100-300 tokens

**Strategy:**
- Keep docs concise (< 500 words each)
- Use small embedding models (haiku)
- Limit context to top 2 docs
- Set `maxTokens` to a reasonable ceiling (300-500)

**Budget for this challenge:** ≤ 3000 tokens, ≤ 12000 ms

## Test Cases

1. **Single-document answer:** Question fully answered by one document
2. **Multi-document answer:** Answer requires combining info from two docs
3. **Not found:** Question is about something not in the docs; model says so
4. **Irrelevant docs:** Retrieved docs don't help; model still answers appropriately
5. **Ambiguous query:** Question could match multiple docs; model uses the top 2
6. **Keyword vs. semantic:** Query doesn't share keywords with doc but is semantically similar

## Real-World RAG Systems

### Langchain/LlamaIndex
Popular frameworks that abstract away RAG complexity:
```python
from langchain.chat_models import ChatOpenAI
from langchain.document_loaders import PyPDFLoader
from langchain.embeddings import OpenAIEmbeddings
from langchain.vectorstores import Chroma
from langchain.chains import RetrievalQA

# One-liner RAG setup
qa = RetrievalQA.from_chain_type(
  llm=ChatOpenAI(),
  chain_type="stuff",
  retriever=Chroma.from_documents(...).as_retriever()
)
```

### Vector Databases
**Pinecone, Weaviate, Milvus** provide:
- Approximate nearest neighbor (ANN) search for millions of documents
- Metadata filtering
- Reranking
- Batch indexing

Example (Pinecone):
```python
index.query(vector, top_k=5, filters={"category": "news"})
```

### Enterprise RAG
- **Hybrid search:** Combine embeddings + keyword search (BM25)
- **Security:** Row-level access control on documents
- **Versioning:** Track document versions, dates
- **Metadata filtering:** "Only search in Q3 documents"

## Key Takeaways

1. **RAG = Retrieval + Augmentation + Generation**
2. **Retrieval:** Use embeddings to find relevant documents
3. **Augmentation:** Add them to the prompt as context
4. **Generation:** Let the model answer based on that context
5. **Citations:** Always tell the user where information came from
6. **Not found:** Model should recognize when it can't answer from the docs
7. **Budget:** Batch operations, keep documents small, limit context size
