# Embedding Basics

**Act 2 · The Index**

You've learned to talk to the model. Now teach it to understand *meaning*. Embeddings
convert text into vectors where similar ideas live close together. This is the
foundation of semantic search, RAG, and knowledge retrieval.

## Your task

Implement `embed(text: string, docs: string[]): Promise<{ docIndex: number, similarity: number }>` that:

1. Calls the model to embed the input `text` and each doc in the `docs` array
2. Computes cosine similarity between the input embedding and each doc embedding
3. Returns the index and similarity score of the **most similar doc**

You must stay **within budget** and find the right doc on every test case.

## How it works

An embedding is a dense vector. Two embeddings with high cosine similarity mean the
texts are *semantically similar* — they discuss the same concept, even with different words.

## Tips

- Request embeddings as JSON vectors from the model (a learning hack; prod uses real embedding APIs)
- Implement cosine similarity: `dot(a, b) / (norm(a) * norm(b))`
- Start by embedding just one or two docs, then scale to the full set

## Test cases

- Exact match (query matches one doc exactly)
- Semantic match (query is paraphrased, but one doc means the same thing)
- Edge case (empty or very short docs)
