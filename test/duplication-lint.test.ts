// Duplication lint (docs/product/product.md 4.3; docs/build/phase0/01-phase0.md): the same sentence, or a near-identical
// one, must not be written in two places of what the model reads: the core, rules/*.md, skills, tool descriptions.
// An intentional repeat is listed in test/duplication-allowlist.json with a reason. The lint cannot see two sentences
// that mean the same in different words; that needs the behavior evals (product.md 7.2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { markdownFiles, toolDeclarations, toolDescriptions } from "../scripts/measure-context.mjs";
import { loadRecordSet } from "../extensions/core/records.ts";
import { contextFor, detailFiles, renderCoreParts } from "../extensions/core/render.ts";

const root = resolve(import.meta.dirname, "..");

/**
 * minWords: a unit shorter than this is a phrase, not a sentence.
 * near: word-set similarity from which two different units are near-identical (of at least nearMinWords words).
 * run: product.md 4.3, no sequence of 12 words in two different sources.
 */
const DEFAULTS = { minWords: 6, near: 0.8, nearMinWords: 8, run: 12 };

type Unit = { source: string; text: string; words: string[] };
type Finding = { kind: "sentence" | "near" | "run"; id: string; sources: string[]; text: string };

/** Lowercase words; punctuation and markdown marks removed; `qbit_ask` and `r19` stay one word each. */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/&apos;|&quot;/g, "'")
    .replace(/[^a-z0-9_'\s-]/g, " ")
    .replace(/'/g, "")
    .split(/\s+/)
    .filter((w) => w !== "" && !/^-+$/.test(w));
}

/** Units: one per line, table cell or sentence, so a rule repeated inside a table row or a paragraph is still seen. */
function unitsOf(source: string, text: string, minWords: number): Unit[] {
  const out: Unit[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) continue; // code fence
    if (/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) continue; // table separator and frontmatter fence
    const cells = line.includes("|") ? line.split("|") : [line];
    for (const cell of cells) {
      for (const sentence of cell.split(/(?<=[.!?;:])\s+/)) {
        const w = words(sentence.replace(/^\s*(#+|[-*]|\d+\.)\s+/, ""));
        if (w.length >= minWords) out.push({ source, text: sentence.trim(), words: w });
      }
    }
  }
  return out;
}

/** The first ten words of a passage: the stable name of a finding, used by the allow-list. */
const idOf = (w: string[]) => w.slice(0, 10).join(" ");

function findDuplicates(sources: Record<string, string>, o: Partial<typeof DEFAULTS> = {}): Finding[] {
  const { minWords, near, nearMinWords, run } = { ...DEFAULTS, ...o };
  const units = Object.entries(sources).flatMap(([name, text]) => unitsOf(name, text, minWords));
  const findings: Finding[] = [];

  // 1. The same normalized sentence twice (in two sources or twice in one).
  const byText = new Map<string, Unit[]>();
  for (const u of units) {
    const key = u.words.join(" ");
    byText.set(key, [...(byText.get(key) ?? []), u]);
  }
  for (const list of byText.values()) {
    if (list.length < 2) continue;
    findings.push({ kind: "sentence", id: idOf(list[0].words), sources: [...new Set(list.map((u) => u.source))], text: list[0].text });
  }

  // 2. Near-identical units: the same set of words, give or take a few.
  const distinct = [...byText.values()].map((l) => ({ u: l[0], set: new Set(l[0].words) }));
  for (let i = 0; i < distinct.length; i++) {
    for (let j = i + 1; j < distinct.length; j++) {
      const a = distinct[i], b = distinct[j];
      if (a.u.words.length < nearMinWords || b.u.words.length < nearMinWords) continue;
      let common = 0;
      for (const w of a.set) if (b.set.has(w)) common++;
      if (common / (a.set.size + b.set.size - common) >= near)
        findings.push({ kind: "near", id: idOf(a.u.words), sources: [...new Set([a.u.source, b.u.source])], text: `${a.u.text}  ~  ${b.u.text}` });
    }
  }

  // 3. A run of `run` words shared by two different sources, even across sentence and line breaks.
  const seen = new Map<string, string>();
  const runs: Finding[] = [];
  for (const [name, text] of Object.entries(sources)) {
    const w = words(text);
    let open: Finding | undefined; // the passage the previous window belonged to
    for (let at = 0; at + run <= w.length; at++) {
      const gram = w.slice(at, at + run).join(" ");
      const prior = seen.get(gram);
      if (prior === undefined) seen.set(gram, name);
      if (prior === undefined || prior === name) {
        open = undefined;
        continue;
      }
      // The windows of one long repeat overlap: one finding per passage, grown by the new last word.
      if (open !== undefined && open.sources[0] === prior) open.text += " " + w[at + run - 1];
      else {
        open = { kind: "run", id: idOf(w.slice(at)), sources: [prior, name], text: gram };
        runs.push(open);
      }
    }
  }
  findings.push(...runs);

  const keys = new Set<string>();
  return findings.filter((f) => {
    const key = `${f.kind}|${f.id}|${f.sources.join("|")}`;
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

/** Every `description` string inside a JSON schema, in document order. */
function parameterDescriptions(schema: unknown): string[] {
  if (Array.isArray(schema)) return schema.flatMap(parameterDescriptions);
  if (schema === null || typeof schema !== "object") return [];
  return Object.entries(schema as Record<string, unknown>).flatMap(([k, v]) => (k === "description" && typeof v === "string" ? [v] : parameterDescriptions(v)));
}

async function repoSources(): Promise<Record<string, string>> {
  const sources: Record<string, string> = {};
  // What the model reads, rendered from the rule records: the core and each mode paragraph, then the committed on-demand files.
  // The records themselves are not a source: a record rendered into two layers is one source, not a repeat (unit 1).
  const set = loadRecordSet(join(root, "rules"));
  const organic = renderCoreParts(set, contextFor({ mode: "organic" }));
  sources["core"] = organic.core;
  sources["mode:organic"] = organic.mode;
  sources["mode:full-delegation"] = renderCoreParts(set, contextFor({ mode: "full-delegation" })).mode;
  for (const f of detailFiles(set)) sources[`rules/${f}`] = readFileSync(join(root, "rules", f), "utf8");
  // The skill of an optional module is read only with its module on, and its templates repeat their own example on purpose:
  // it is linted apart (D9), with the module-on core.
  for (const p of markdownFiles(root, "skills")) if (!p.startsWith("skills/bcdd/")) sources[p] = readFileSync(join(root, p), "utf8");
  for (const [name, text] of await toolDescriptions(root)) sources[`tool:${name}`] = text;
  // The descriptions inside each tool's parameters are read by the model too (spec test 10 of unit 1: the lint covers them).
  for (const [name, d] of await toolDeclarations(root)) sources[`params:${name}`] = parameterDescriptions(d.parameters).join("\n");
  return sources;
}

type Allowed = { id: string; sources: string[]; reason: string; fix?: string };
const allowlist: { entries: Allowed[] } = JSON.parse(readFileSync(join(import.meta.dirname, "duplication-allowlist.json"), "utf8"));
const keyOf = (id: string, sources: string[]) => `${id}|${[...sources].sort().join("|")}`;

// ---- the detector itself

test("D1 the same sentence in two sources is found, whatever its case, punctuation or markdown", () => {
  const f = findDuplicates({
    "a.md": "Write only after you declared what you understood.\nOther text here that is unique to a.",
    "b.md": "- **Write only** after you declared what you understood!\nSomething else entirely different in b file.",
  });
  assert.equal(f.filter((x) => x.kind === "sentence").length, 1);
  assert.deepEqual([...f[0].sources].sort(), ["a.md", "b.md"]);
});

test("D2 two sentences that differ by a few words are found as near-identical", () => {
  const f = findDuplicates({
    "a.md": "Ask the user one real decision when the request is ambiguous and a wrong guess costs rework.",
    "b.md": "Ask the user one real decision when the request is ambiguous and a wrong guess would cost rework.",
  }, { run: 40 });
  assert.ok(f.some((x) => x.kind === "near"), JSON.stringify(f));
});

test("D3 a 12-word run shared across a line break is found once, not once per window", () => {
  const f = findDuplicates({
    "a.md": "one two three four five six seven eight nine ten eleven twelve thirteen fourteen",
    "b.md": "alpha beta. one two three four five six\nseven eight nine ten eleven twelve thirteen gamma",
  });
  assert.equal(f.filter((x) => x.kind === "run").length, 1, JSON.stringify(f));
});

test("D4 short repeated phrases, table separators and unrelated text are not findings", () => {
  const f = findDuplicates({
    "a.md": "| a | b |\n|---|---|\nRead first.\nA completely different sentence about databases and schemas lives here.",
    "b.md": "| a | b |\n|---|---|\nRead first.\nAnother unrelated sentence regarding colours and typography appears in this one.",
  });
  assert.deepEqual(f, []);
});

// ---- the repository

test("D5 every repeat in rules, skills, tool descriptions and the core is on the allow-list", async () => {
  const found = findDuplicates(await repoSources());
  const allowed = new Set(allowlist.entries.map((e) => keyOf(e.id, e.sources)));
  const loose = found.filter((f) => !allowed.has(keyOf(f.id, f.sources)));
  assert.deepEqual(
    loose.map((f) => ({ id: f.id, sources: f.sources, kind: f.kind, text: f.text.slice(0, 200) })),
    [],
    "remove the repeat, or add it to test/duplication-allowlist.json with a reason",
  );
});

test("D6 every allow-list entry has a reason, is still a real repeat, and says when it will be fixed", async () => {
  const present = new Set(findDuplicates(await repoSources()).map((f) => keyOf(f.id, f.sources)));
  for (const e of allowlist.entries) {
    assert.ok(typeof e.reason === "string" && e.reason.trim().length >= 15, `reason missing: ${e.id}`);
    assert.ok(Array.isArray(e.sources) && e.sources.length >= 1, `sources missing: ${e.id}`);
    assert.ok(e.fix === undefined || /^Phase \d+/.test(e.fix), `fix must name the phase: ${e.id}`);
    assert.ok(present.has(keyOf(e.id, e.sources)), `stale entry, the repeat is gone: ${e.id}`);
  }
  assert.equal(new Set(allowlist.entries.map((e) => keyOf(e.id, e.sources))).size, allowlist.entries.length, "duplicate entry");
});

test("D7 with the looser thresholds of D50.7 (5-word sentences) no repeat is left between the rendered core and the on-demand files (unit 1)", async () => {
  const found = findDuplicates(await repoSources(), { minWords: 5 });
  const allowed = new Set(allowlist.entries.map((e) => keyOf(e.id, e.sources)));
  assert.deepEqual(
    found.filter((f) => !allowed.has(keyOf(f.id, f.sources))).map((f) => ({ id: f.id, sources: f.sources, kind: f.kind })),
    [],
  );
});

test("D9 with the contract module on, the core, the module's on-demand file and the skill's instructions repeat nothing", async () => {
  const set = loadRecordSet(join(root, "rules"));
  const on = renderCoreParts(set, contextFor({ mode: "organic", modules: new Set(["bcdd"]) }));
  const sources: Record<string, string> = { "core:bcdd": on.core, "mode:bcdd": on.mode, "rules/contract.md": readFileSync(join(root, "rules", "contract.md"), "utf8") };
  for (const f of ["SKILL.md", "references/modos.md", "references/redaccion.md"]) sources[`skills/bcdd/${f}`] = readFileSync(join(root, "skills", "bcdd", f), "utf8");
  const allowed = new Set(allowlist.entries.map((e) => keyOf(e.id, e.sources)));
  // Two lines of the owner's skill that echo each other (its decision table and its mode sections) are its own text; what must not happen is a repeat
  // between the skill and what qbit-ai writes (the core, contract.md).
  const found = findDuplicates(sources).filter((f) => !allowed.has(keyOf(f.id, f.sources)) && f.sources.some((s) => !s.startsWith("skills/bcdd/")));
  assert.deepEqual(found.map((f) => ({ id: f.id, sources: f.sources, kind: f.kind, text: f.text.slice(0, 160) })), []);
});

test("D8 the lint reads the descriptions inside parameter schemas, and the repository has some", async () => {
  assert.deepEqual(parameterDescriptions({ properties: { a: { type: "string", description: "one" }, b: { items: { description: "two" } } } }), ["one", "two"]);
  const sources = await repoSources();
  assert.match(sources["params:qbit_declare"], /RN-nn ids; \[\] for none/);
  assert.equal(Object.keys(sources).filter((k) => k.startsWith("params:")).length, 9);
  const found = findDuplicates({ "tool:x": "Never write the file before you declared what you understood.", "params:x": "never write the file before you declared what you understood" });
  assert.equal(found.filter((f) => f.kind === "sentence").length, 1);
});
