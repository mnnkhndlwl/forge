declare const forge: {
  llm(opts: {
    prompt: string;
    system?: string;
    maxTokens?: number;
  }): Promise<{ text: string; tokens: number }>;
  log(...args: unknown[]): void;
};

interface ToolCall {
  tool: string;
  args: Record<string, unknown>;
}

// Stub tool implementations
function calculator(expr: string): string {
  try {
    const result = Function('"use strict"; return (' + expr + ")")();
    return String(result);
  } catch {
    return "Invalid expression";
  }
}

function weather(city: string): string {
  const temps: Record<string, number> = {
    london: 15,
    paris: 16,
    tokyo: 22,
    newyork: 18,
  };
  const temp = temps[city.toLowerCase()] ?? 20;
  return `${temp}°C in ${city}`;
}

function translator(text: string, lang: string): string {
  // Stub: just return a marker
  return `[Translated to ${lang}]: ${text}`;
}

export async function toolUse(userRequest: string): Promise<string> {
  // ── STEP 1 · Ask the model which tool to use ──────────────────────────
  const system =
    "You are a helpful assistant with access to tools. Analyze the user's request and decide which tool (calculator, weather, translator) to use. Output ONLY a JSON object: {\"tool\": \"name\", \"args\": {...}}";

  const { text: modelResponse } = await forge.llm({
    prompt: userRequest,
    system,
    maxTokens: 200,
  });

  // ── STEP 2 · Parse the tool call ──────────────────────────────────────
  let toolCall: ToolCall;
  try {
    toolCall = JSON.parse(modelResponse) as ToolCall;
  } catch {
    return "Failed to parse tool call";
  }

  // ── STEP 3 · Validate and execute ────────────────────────────────────
  // TODO: validate the tool exists and args are correct type
  // TODO: call the appropriate function (calculator, weather, translator)
  // TODO: return the result as a string

  // Placeholder:
  return `Unknown tool: ${toolCall.tool}`;
}
