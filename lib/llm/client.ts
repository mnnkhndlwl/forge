import Anthropic from "@anthropic-ai/sdk";
import { modelFor } from "./models";
import type {
  ForgeLLMOptions,
  ForgeLLMResult,
  ForgeRuntime,
} from "@/lib/eval/types";

// ---------------------------------------------------------------------------
// MeteredLLM — the single chokepoint for every model call reachable from
// learner code. It (a) counts input+output tokens, (b) selects the model by
// role, (c) enforces a hard ceiling so a runaway loop can't burn unbounded
// compute. The budget *gate* (pass/fail) lives in the API scorer, not here —
// this client lets calls run slightly over budget so the overage is measurable
// (e.g. "1820/1500 tokens"), but stops a true runaway at hardCapTokens.
// ---------------------------------------------------------------------------

export interface LLMCall {
  model: string;
  system?: string;
  prompt: string;
  maxTokens: number;
}

export interface LLMResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/** Pluggable so tests can run the meter without network. */
export type Transport = (call: LLMCall) => Promise<LLMResponse>;

export class BudgetExceededError extends Error {
  constructor(
    public readonly tokensUsed: number,
    public readonly hardCap: number
  ) {
    super(
      `Hard token ceiling exceeded: ${tokensUsed} > ${hardCap}. Aborting run.`
    );
    this.name = "BudgetExceededError";
  }
}

export interface MeteredLLMOptions {
  transport: Transport;
  /** Abort the run if cumulative tokens exceed this. Bounds compute cost. */
  hardCapTokens?: number;
  /** Default output cap when a call doesn't specify one. */
  defaultMaxTokens?: number;
}

export class MeteredLLM {
  private _tokens = 0;
  private _calls = 0;
  private readonly transport: Transport;
  private readonly hardCapTokens: number;
  private readonly defaultMaxTokens: number;
  readonly logs: string[] = [];

  constructor(opts: MeteredLLMOptions) {
    this.transport = opts.transport;
    this.hardCapTokens = opts.hardCapTokens ?? Number.POSITIVE_INFINITY;
    this.defaultMaxTokens = opts.defaultMaxTokens ?? 512;
  }

  get tokensUsed(): number {
    return this._tokens;
  }

  get callCount(): number {
    return this._calls;
  }

  async complete(opts: ForgeLLMOptions): Promise<ForgeLLMResult> {
    if (this._tokens >= this.hardCapTokens) {
      throw new BudgetExceededError(this._tokens, this.hardCapTokens);
    }
    const call: LLMCall = {
      model: modelFor(opts.role),
      system: opts.system,
      prompt: opts.prompt,
      maxTokens: opts.maxTokens ?? this.defaultMaxTokens,
    };
    const res = await this.transport(call);
    const tokens = res.inputTokens + res.outputTokens;
    this._tokens += tokens;
    this._calls += 1;
    if (this._tokens > this.hardCapTokens) {
      // count it, then refuse further calls
      throw new BudgetExceededError(this._tokens, this.hardCapTokens);
    }
    return { text: res.text, tokens };
  }

  /** A ForgeRuntime view to inject into the sandbox / harness. */
  toForge(): ForgeRuntime {
    return {
      llm: (o) => this.complete(o),
      log: (...args: unknown[]) => {
        this.logs.push(args.map((a) => stringify(a)).join(" "));
      },
    };
  }
}

function stringify(a: unknown): string {
  if (typeof a === "string") return a;
  try {
    return JSON.stringify(a);
  } catch {
    return String(a);
  }
}

// ---------------------------------------------------------------------------
// Default transport: the real Anthropic API.
// ---------------------------------------------------------------------------
let _anthropic: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!_anthropic) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set.");
    _anthropic = new Anthropic({ apiKey });
  }
  return _anthropic;
}

export const anthropicTransport: Transport = async (call) => {
  const msg = await anthropic().messages.create({
    model: call.model,
    max_tokens: call.maxTokens,
    system: call.system,
    messages: [{ role: "user", content: call.prompt }],
  });
  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return {
    text,
    inputTokens: msg.usage.input_tokens,
    outputTokens: msg.usage.output_tokens,
  };
};
