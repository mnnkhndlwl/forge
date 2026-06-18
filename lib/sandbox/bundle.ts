import { build } from "esbuild";

// ---------------------------------------------------------------------------
// Transpile + bundle the learner module and the hidden harness into a single
// self-contained IIFE that exposes `__forge.__run(forge)`. Runs server-side
// only; the produced JS is what gets executed inside the sandbox boundary.
//
// The learner references a global `forge` (declared, not imported) — esbuild
// leaves that as a free global, which the sandbox supplies before running.
// `import type` lines in the harness are erased by esbuild.
// ---------------------------------------------------------------------------

const ENTRY = `
import * as __learner from "__learner__";
import { runEval } from "__harness__";
export async function __run(forge) {
  return runEval(__learner, forge);
}
`;

export async function bundleEval(
  learnerCode: string,
  evalSource: string
): Promise<string> {
  const result = await build({
    stdin: { contents: ENTRY, resolveDir: process.cwd(), loader: "ts" },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "__forge",
    platform: "node",
    target: "node18",
    legalComments: "none",
    // resolve the two virtual modules to the in-memory sources
    plugins: [
      {
        name: "forge-virtual",
        setup(b) {
          b.onResolve({ filter: /^__(learner|harness)__$/ }, (args) => ({
            path: args.path,
            namespace: "forge-virtual",
          }));
          b.onLoad(
            { filter: /.*/, namespace: "forge-virtual" },
            (args) => ({
              contents:
                args.path === "__learner__" ? learnerCode : evalSource,
              loader: "ts",
              // type-only imports in the harness (e.g. @/lib/eval/types) get
              // erased; nothing else should resolve outward.
              resolveDir: process.cwd(),
            })
          );
        },
      },
    ],
  });

  const file = result.outputFiles?.[0];
  if (!file) throw new Error("esbuild produced no output");
  return file.text;
}
