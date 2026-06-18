"use strict";
// Local sandbox worker — runs as a forked child process (NOT the Next.js
// process). Receives a self-contained bundle, supplies a `forge` global whose
// llm() round-trips to the parent over IPC (the parent holds the API key and
// the token meter), runs __forge.__run, and reports the ChallengeResult back.
//
// This is the DEV isolation boundary. E2B is the production one. Either way,
// untrusted learner code never shares the request process.

const vm = require("vm");

const pending = new Map();
let nextId = 1;
const logs = [];

function callParentLLM(opts) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    process.send({ type: "llm", id, opts });
  });
}

const forge = {
  llm: (opts) => callParentLLM(opts),
  log: (...args) => {
    logs.push(
      args
        .map((a) => {
          if (typeof a === "string") return a;
          try {
            return JSON.stringify(a);
          } catch {
            return String(a);
          }
        })
        .join(" ")
    );
  },
};

process.on("message", async (msg) => {
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "run") {
    try {
      // expose the global the learner code references
      globalThis.forge = forge;
      vm.runInThisContext(msg.code, { filename: "submission.js" });
      const bundle = globalThis.__forge;
      if (!bundle || typeof bundle.__run !== "function") {
        throw new Error("Bundle did not expose __run()");
      }
      const result = await bundle.__run(forge);
      process.send({ type: "result", result, logs });
    } catch (err) {
      process.send({
        type: "error",
        kind: "runtime",
        message: err && err.message ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === "llm-result") {
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.value);
    else p.reject(new Error(msg.message || "llm call failed"));
    return;
  }
});

// safety: if the parent goes away, exit
process.on("disconnect", () => process.exit(0));
