// The worker script shipped INTO the E2B sandbox. Kept as a string (not a file)
// so it travels with the build. Mirrors the local worker's protocol but over
// stdin/stdout instead of IPC, since the sandbox is a separate machine.
//
// It holds NO API key: every llm() call is emitted on stdout and answered by
// the trusted parent over stdin.

export const E2B_WORKER_SOURCE = String.raw`"use strict";
const vm = require("vm");
const fs = require("fs");

const LLM_REQ = "__FORGE_LLM__";
const LLM_RES = "__FORGE_LLM_RESULT__";
const RESULT = "__FORGE_RESULT__";
const LOG = "__FORGE_LOG__";

const pending = new Map();
let nextId = 1;

function send(line) { process.stdout.write(line + "\n"); }

const forge = {
  llm: (opts) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    send(LLM_REQ + JSON.stringify({ id, opts }));
  }),
  log: (...args) => {
    send(LOG + args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
  },
};

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, nl);
    buffer = buffer.slice(nl + 1);
    handle(line.trim());
  }
});

async function handle(line) {
  if (line === "__START__") return run();
  if (line.startsWith(LLM_RES)) {
    const msg = JSON.parse(line.slice(LLM_RES.length));
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.value); else p.reject(new Error(msg.message || "llm failed"));
  }
}

async function run() {
  try {
    const code = fs.readFileSync("/home/user/bundle.js", "utf8");
    globalThis.forge = forge;
    vm.runInThisContext(code, { filename: "submission.js" });
    const bundle = globalThis.__forge;
    if (!bundle || typeof bundle.__run !== "function") throw new Error("Bundle missing __run");
    const result = await bundle.__run(forge);
    send(RESULT + JSON.stringify({ result }));
  } catch (err) {
    send(RESULT + JSON.stringify({ error: err && err.message ? err.message : String(err) }));
  } finally {
    setTimeout(() => process.exit(0), 50);
  }
}
`;
