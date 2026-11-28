#!/usr/bin/env node
// Writes what the rule records generate: the on-demand files under rules/ and the golden files of every host shape.
//   npm run rules:build                     write them (node scripts/rules-build.mjs)
//   npm run rules:build -- --check          exit 1 when a committed file differs from its render (CI runs this)
// Docs: docs/build/phase4/01-rule-records.md sections 3.3 and 3.4. Tests: test/rule-records.test.ts (RR-6).
import { existsSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadRecordSet } from "../extensions/core/records.ts";
import { HOST_NAMES, REFERENCE_RULES_DIR, PI_DEFAULT_TOOLS, contextFor, detailFiles, renderCore, renderDetail } from "../extensions/core/render.ts";
import { loadHostProfile, renderHostBlock } from "../extensions/core/hosts.ts";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");


/** The renders kept as golden files: [host, name, context overrides]. Hosts without the qbit tools get no tool. */
export const GOLDEN = [
  ["pi", "default", {}],
  ["pi", "full-delegation", { mode: "full-delegation" }],
  ["pi", "no-delegation", { tools: new Set(["qbit_declare", "qbit_ask", "qbit_close", "qbit_recall"]) }],
  ["claude-code", "default", { tools: new Set() }],
  ["claude-code", "codegraph", { tools: new Set(["codegraph"]) }],
  ["codex", "default", { tools: new Set() }],
  ["opencode", "default", { tools: new Set() }],
  // the contract module on (docs/build/phase4/03-method-module.md): a fourth element names the folder
  ["pi", "default", { modules: new Set(["bcdd"]) }, "bcdd-on"],
  ["pi", "full-delegation", { mode: "full-delegation", modules: new Set(["bcdd"]) }, "bcdd-on"],
];

/** Every generated file as a map of repository-relative path to text. */
export function buildOutputs(root = here) {
  const rulesDir = join(root, "rules");
  const set = loadRecordSet(rulesDir);
  const out = new Map();
  for (const f of detailFiles(set)) out.set(`rules/${f}`, renderDetail(set, f));
  for (const [host, name, overrides, dir = host] of GOLDEN) {
    const ctx = contextFor({ host, rulesDir: REFERENCE_RULES_DIR, ...overrides });
    const text = host === "pi" ? renderCore(set, ctx) : renderHostBlock(set, loadHostProfile(rulesDir, host), ctx);
    out.set(`test/golden/${dir}/${name}.md`, text);
  }
  return out;
}

function main(argv) {
  const check = argv.includes("--check");
  let stale = 0;
  for (const [path, text] of buildOutputs()) {
    const file = join(here, path);
    const current = existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : undefined;
    if (current === text) continue;
    stale++;
    if (check) console.error(`differs: ${path}`);
    else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
      console.log(`wrote ${path}`);
    }
  }
  return check && stale > 0 ? 1 : 0;
}

if (isMainModule(process.argv[1], import.meta.url)) process.exitCode = main(process.argv.slice(2));

/** True when this file is the script node was asked to run, comparing real paths: a linked folder
 * (macOS: /var is /private/var) makes argv[1] and import.meta.url spell the same file differently. */
function isMainModule(argv1, metaUrl) {
  if (!argv1) return false;
  try {
    return realpathSync(resolve(argv1)) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
