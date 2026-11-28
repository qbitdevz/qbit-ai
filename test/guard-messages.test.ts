// Phase 4 unit 1b: the guard-message lint (docs/build/phase4/01-rule-records.md section 7).
// A message a guard shows the model starts with the ID of the rule it enforces and is at most 400 bytes. The lint reads the
// string literals it can find in extensions/guards/*.ts; a message built from pieces is seen only by its first literal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dir = join(root, "extensions", "guards");
const MAX = 400;
const LIT = "(\"(?:[^\"\\\\\\n]|\\\\.)*\"|'(?:[^'\\\\\\n]|\\\\.)*'|`(?:[^`\\\\]|\\\\.)*`)";
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

/** The inside of a literal, as the source writes it. */
const inner = (lit: string) => lit.slice(1, -1);

/** Message literals of one source file: where a guard says why it refused or blocked. */
export function messageLiterals(source: string): string[] {
  const found: string[] = [];
  const patterns = [
    new RegExp(`\\breason:\\s*${LIT}`, "g"), // { kind: "deny", reason: "..." }
    new RegExp(`\\bdeny\\(\\s*"[A-Z]\\d+"\\s*,\\s*${LIT}`, "g"), // deny("R09", "...")
    new RegExp(`\\brefuse\\(\\s*${LIT}`, "g"), // refuse("...")
    new RegExp(`\\bexport const \\w*(?:BLOCK|REASON)\\w*\\s*=\\s*${LIT}`, "g"),
    new RegExp(`${LIT}`, "g"), // any literal that opens with an old prefix, wherever it is built
  ];
  for (const [i, p] of patterns.entries()) {
    for (const m of source.matchAll(p)) {
      const lit = m[1];
      if (i === 4 && !/^Blocked:|^Refused:/.test(inner(lit))) continue;
      found.push(inner(lit));
    }
  }
  return [...new Set(found)];
}

/** Problems of one file: a message that does not start with one of the file's own rule IDs, or is too long. */
export function lintGuardMessages(file: string, source: string): string[] {
  const ids = new Set([...source.matchAll(/"([A-Z]\d{1,2})"/g)].map((m) => m[1]));
  const problems: string[] = [];
  for (const text of messageLiterals(source)) {
    const id = /^([A-Z]\d{1,2}) /.exec(text)?.[1];
    // the runner speaks for whichever guard it is running: its ID is a variable
    if (id === undefined && /^\$\{(?:current|result\.id)\} /.test(text)) continue;
    if (id === undefined) problems.push(`${file}: does not start with a rule ID: "${text.slice(0, 70)}"`);
    else if (!ids.has(id)) problems.push(`${file}: starts with ${id}, a rule this file does not enforce: "${text.slice(0, 50)}"`);
    if (bytes(text) > MAX) problems.push(`${file}: ${bytes(text)} bytes, over ${MAX}: "${text.slice(0, 50)}"`);
  }
  return problems;
}

test("GM-1 the lint finds a message without a rule ID, an old prefix, a foreign ID and a message over 400 bytes", () => {
  const src = (msg: string) => `const A = { id: "A14", reason: "${msg}" };`;
  assert.deepEqual(lintGuardMessages("x.ts", src("A14 Blocked: call it.")), []);
  assert.equal(lintGuardMessages("x.ts", src("Blocked: call it.")).length, 1);
  assert.equal(lintGuardMessages("x.ts", src("A15 Blocked: call it.")).length, 1);
  assert.equal(lintGuardMessages("x.ts", src(`A14 ${"x".repeat(MAX)}`)).length, 1);
  assert.deepEqual(lintGuardMessages("x.ts", src(`A14 ${"x".repeat(MAX - 4)}`)), []);
  assert.equal(lintGuardMessages("x.ts", `const f = deny("R09", \`Refused: no.\`);\nconst id = "R09";`).length, 1);
  assert.deepEqual(lintGuardMessages("x.ts", `const f = deny("R09", \`R09 Refused: no \${x}.\`);`), []);
  assert.equal(lintGuardMessages("x.ts", `export const BLOCK_X = "nothing";\nconst id = "A14";`).length, 1);
});

test("GM-2 every guard message literal starts with its rule ID and is at most 400 bytes", () => {
  let literals = 0;
  const problems: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts")).sort()) {
    const source = readFileSync(join(dir, f), "utf8");
    literals += messageLiterals(source).length;
    problems.push(...lintGuardMessages(f, source));
  }
  assert.ok(literals >= 30, `only ${literals} message literals found: the lint is not looking at the guards`);
  assert.deepEqual(problems, []);
});
