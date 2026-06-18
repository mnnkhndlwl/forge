# RAG Builder

**Act 2 · The Index (continued)**

Now that you can embed text and find similar documents, build the retrieval-augmented
generation (RAG) pipeline: retrieve relevant context and augment the model's prompt
with it so it can answer questions grounded in your documents.

## Your task

Implement `retrieveAugment(question: string, docs: string[]): Promise<string>` that:

1. Embeds the `question` (use your Act 2.1 embedding logic or call the model)
2. Finds the **top 2 most relevant docs** by similarity
3. Augments the prompt: asks the model to answer the question *using the retrieved docs*
4. Returns the model's answer

## Why this matters

RAG is how you ground LLMs in private knowledge. The model can't access your docs
directly, so you retrieve relevant ones and paste them into the prompt. This is how
Q&A over custom documents works.

## Tips

- Reuse embedding logic from Act 2.1
- Retrieve the **top 2** docs (or fewer if you have < 2)
- Write a system prompt that tells the model to use the docs and cite them

## Test cases

- Question answered in one doc
- Question requires combining info from two docs
- Question not answered in docs (model should say "not found")
