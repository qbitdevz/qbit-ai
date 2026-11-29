// Rule records: one Markdown file per rule under `rules/records/`, parsed and validated here.
// Pure: no Pi imports, tests load it directly (docs/build/phase4/01-rule-records.md section 3.1).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const LAYERS = ["core", "core-row", "detail", "role", "tool", "skill-line", "mode", "module", "persona"] as const;
export type Layer = (typeof LAYERS)[number];
export const KINDS = ["text", "code", "both"] as const;
const KEYS = ["id", "kind", "layer", "order", "needs", "max", "guard", "file", "evals", "items", "claims"] as const;
const NEEDS = /^(tool|module|host|mode|persona):[A-Za-z0-9_*-]+$/;
const SECTION = /^## (core|detail|description|parameters|role:[a-z-]+|host:[a-z-]+|module:[a-z-]+)\s*$/;

export interface RuleRecord {
  id: string;
  kind: (typeof KINDS)[number];
  layer: Layer;
  order: number;
  needs: string[];
  max?: number;
  guard?: string;
  file?: string;
  evals: string[];
  /** Data a record carries for code: `items:` in the front matter, one JSON object per `- ` line (L01 uses it). Empty when absent. */
  items?: unknown[];
  /** Data for code in the same form as `items`: the claim patterns of R25 (docs/build/phase4/05-claims-against-events.md 3.4). Empty when absent. */
  claims?: unknown[];
  /** Section name (`core`, `detail`, `description`, `parameters`, `role:verify`, `host:codex`, ...) to its text, trimmed of surrounding blank lines. */
  sections: Map<string, string>;
}

export interface RecordSet {
  records: RuleRecord[];
  snippets: Record<string, string>;
}

const lf = (s: string) => s.replace(/\r\n/g, "\n");

/** `a`, `[a, b]` or `[]` to a list of strings. */
function list(value: string, key: string, name: string): string[] {
  const m = /^\[(.*)\]$/.exec(value.trim());
  if (!m) throw new Error(`${name}: ${key} must be a list like [a, b]`);
  return m[1].split(",").map((s) => s.trim()).filter((s) => s !== "");
}

/** Front matter and body of a Markdown file, or an error naming the file. */
export function splitFrontMatter(text: string, name: string): { fields: Map<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(lf(text));
  if (!m) throw new Error(`${name}: no front matter`);
  const fields = new Map<string, string>();
  let last: string | undefined;
  for (const line of m[1].split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    // a list entry (`  - ...`) continues the key before it
    if (/^\s+- /.test(line) && last !== undefined) {
      fields.set(last, `${fields.get(last)}\n${line.trim()}`.replace(/^\n/, ""));
      continue;
    }
    const kv = /^([A-Za-z_]+):\s*(.*?)\s*(?:\s#\s.*)?$/.exec(line);
    if (!kv) throw new Error(`${name}: cannot read front matter line "${line}"`);
    fields.set(kv[1], kv[2]);
    last = kv[1];
  }
  return { fields, body: m[2] };
}

/** Sections of a record body. A heading counts only when it is a known section name outside a code fence. */
function sectionsOf(body: string, name: string): Map<string, string> {
  const sections = new Map<string, string[]>();
  let current: string | undefined;
  let fenced = false;
  for (const line of body.split("\n")) {
    if (/^\s*```/.test(line)) fenced = !fenced;
    const h = !fenced && /^## /.test(line) ? SECTION.exec(line) : null;
    if (!fenced && /^## /.test(line) && !h && /^## [a-z][a-z:-]*\s*$/.test(line))
      throw new Error(`${name}: unknown section "${line.trim()}"`);
    if (h) {
      current = h[1];
      if (sections.has(current)) throw new Error(`${name}: section "${current}" appears twice`);
      sections.set(current, []);
    } else if (current !== undefined) sections.get(current)!.push(line);
    else if (line.trim() !== "") throw new Error(`${name}: text before the first section`);
  }
  const out = new Map<string, string>();
  for (const [k, lines] of sections) out.set(k, lines.join("\n").replace(/^\n+|\n+$/g, ""));
  return out;
}

/** The `## parameters` block of a tool record: JSON schema data, optionally inside a json code fence. It must be an object schema. */
export function parseParameters(text: string, name: string): Record<string, unknown> {
  const m = /^```(?:json)?\n([\s\S]*)\n```$/.exec(text.trim());
  let value: unknown;
  try {
    value = JSON.parse(m ? m[1] : text);
  } catch (e) {
    throw new Error(`${name}: parameters is not valid JSON (${(e as Error).message})`);
  }
  if (value === null || typeof value !== "object" || Array.isArray(value) || (value as { type?: unknown }).type !== "object")
    throw new Error(`${name}: parameters must be an object schema ({"type": "object", ...})`);
  return value as Record<string, unknown>;
}

/** Parses one record. `fileName` is `<id>.md`; the id must match it. */
export function parseRecord(text: string, fileName: string): RuleRecord {
  const { fields, body } = splitFrontMatter(text, fileName);
  for (const key of fields.keys()) if (!(KEYS as readonly string[]).includes(key)) throw new Error(`${fileName}: unknown key "${key}"`);
  const need = (key: string) => {
    const v = fields.get(key);
    if (v === undefined || v === "") throw new Error(`${fileName}: missing key "${key}"`);
    return v;
  };
  const id = need("id");
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id)) throw new Error(`${fileName}: bad id "${id}"`);
  if (`${id}.md` !== fileName) throw new Error(`${fileName}: id ${id} does not match the file name ${fileName}`);
  const kind = need("kind");
  if (!(KINDS as readonly string[]).includes(kind)) throw new Error(`${fileName}: kind "${kind}" is not one of ${KINDS.join(", ")}`);
  const layer = need("layer");
  if (!(LAYERS as readonly string[]).includes(layer)) throw new Error(`${fileName}: layer "${layer}" is not one of ${LAYERS.join(", ")}`);
  const order = Number(need("order"));
  if (!Number.isInteger(order) || order < 0) throw new Error(`${fileName}: order must be a whole number`);
  const needs = fields.has("needs") ? list(fields.get("needs")!, "needs", fileName) : [];
  for (const n of needs) if (!NEEDS.test(n)) throw new Error(`${fileName}: needs "${n}" must look like tool:<name>, module:<name>, host:<name>, mode:<name> or persona:<name>`);
  const evals = fields.has("evals") ? list(fields.get("evals")!, "evals", fileName) : [];
  let max: number | undefined;
  if (fields.has("max")) {
    max = Number(fields.get("max"));
    if (!Number.isInteger(max) || max <= 0) throw new Error(`${fileName}: max must be a positive whole number`);
  }
  const jsonLines = (key: "items" | "claims"): unknown[] | undefined => {
    if (!fields.has(key)) return undefined;
    return fields
      .get(key)!
      .split(/\n/)
      .filter((l) => l.trim() !== "")
      .map((l) => {
        if (!l.startsWith("- ")) throw new Error(`${fileName}: ${key} must be lines like - { "n": 1 }`);
        try {
          return JSON.parse(l.slice(2));
        } catch (e) {
          throw new Error(`${fileName}: a ${key} line is not valid JSON (${(e as Error).message})`);
        }
      });
  };
  const items = jsonLines("items");
  const claims = jsonLines("claims");
  const sections = sectionsOf(body, fileName);
  if (sections.size === 0) throw new Error(`${fileName}: no section`);
  if (layer === "detail" && !fields.has("file")) throw new Error(`${fileName}: a detail record names its file`);
  if (layer === "tool") {
    if (!id.startsWith("TOOL-")) throw new Error(`${fileName}: a tool record's id is TOOL-<tool name>`);
    if (!sections.get("description")) throw new Error(`${fileName}: a tool record needs a description section`);
    if (!sections.has("parameters")) throw new Error(`${fileName}: a tool record needs a parameters section`);
    parseParameters(sections.get("parameters")!, fileName);
  }
  if (layer === "role") {
    if (!id.startsWith("ROLE-")) throw new Error(`${fileName}: a role record's id is ROLE-<role>`);
    if (!sections.get(`role:${id.slice(5)}`)) throw new Error(`${fileName}: a role record needs a role:${id.slice(5)} section (the body)`);
  }
  return {
    id,
    kind: kind as RuleRecord["kind"],
    layer: layer as Layer,
    order,
    needs,
    max,
    guard: fields.get("guard"),
    file: fields.get("file"),
    evals,
    ...(items ? { items } : {}),
    ...(claims ? { claims } : {}),
    sections,
  };
}

/** Every record under `<rulesDir>/records` and every snippet under `records/_snippets`. A duplicate id fails the load. */
export function loadRecordSet(rulesDir: string): RecordSet {
  const dir = join(rulesDir, "records");
  const records: RuleRecord[] = [];
  const seen = new Set<string>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    const r = parseRecord(readFileSync(join(dir, f), "utf8"), f);
    if (seen.has(r.id)) throw new Error(`${f}: id ${r.id} is defined twice`);
    seen.add(r.id);
    records.push(r);
  }
  const snippets: Record<string, string> = {};
  const sdir = join(dir, "_snippets");
  if (existsSync(sdir))
    for (const f of readdirSync(sdir).filter((n) => n.endsWith(".md")).sort()) snippets[f.slice(0, -3)] = lf(readFileSync(join(sdir, f), "utf8")).replace(/\n+$/, "");
  return { records, snippets };
}
