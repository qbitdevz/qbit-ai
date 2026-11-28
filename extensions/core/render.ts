// The generated core: pure functions from rule records and a context to the text the model reads.
// No Pi imports (like qbit-core-lib.ts). Docs: docs/build/phase4/01-rule-records.md section 3.3.
import { LAYERS, parseParameters } from "./records.ts";
import type { RecordSet, RuleRecord } from "./records.ts";

export const HOST_NAMES = ["pi", "claude-code", "codex", "opencode"] as const;
export type HostName = (typeof HOST_NAMES)[number];
/** The path used wherever a render needs a stable rules folder: the default home of the rules, 22 characters. */
export const REFERENCE_RULES_DIR = "~/.qbit-ai/agent/rules";

export interface RenderContext {
  host: HostName;
  /** Names of the tools present in the session. */
  tools: ReadonlySet<string>;
  modules: ReadonlySet<string>;
  mode: string;
  persona?: string;
  rulesDir: string;
}

/** The tools qbit-ai registers, plus the one outside tool the core routes to. */
export const PI_DEFAULT_TOOLS: readonly string[] = [
  "qbit_declare", "qbit_ask", "qbit_remember", "qbit_recall",
  "subagent_run", "subagent_continue", "subagent_status", "subagent_result", "subagent_cancel",
  "codegraph",
];

/** A context for a default Pi session (every tool present, organic, no module, no persona), with overrides. */
export function contextFor(overrides: Partial<RenderContext> = {}): RenderContext {
  return {
    host: "pi",
    tools: new Set(PI_DEFAULT_TOOLS),
    modules: new Set(),
    mode: "organic",
    rulesDir: REFERENCE_RULES_DIR,
    ...overrides,
  };
}

/** Whether one `needs` entry holds. */
export function holds(need: string, ctx: RenderContext): boolean {
  const at = need.indexOf(":");
  const kind = need.slice(0, at);
  const name = need.slice(at + 1);
  switch (kind) {
    case "tool": return ctx.tools.has(name);
    case "module": return ctx.modules.has(name);
    case "host": return ctx.host === name;
    case "mode": return ctx.mode === name;
    case "persona": return ctx.persona !== undefined && (name === "*" || ctx.persona === name);
    default: return false;
  }
}

const expand = (text: string, set: RecordSet, ctx?: RenderContext): string =>
  text
    .replace(/\{\{snippet:([A-Za-z0-9-]+)\}\}/g, (_m, name: string) => {
      const s = set.snippets[name];
      if (s === undefined) throw new Error(`unknown snippet "${name}"`);
      return s;
    })
    .replace(/\{\{rulesDir\}\}/g, () => ctx?.rulesDir ?? "{{rulesDir}}");

/**
 * The text of a record for this context, or undefined when it is not emitted. A record whose tool is absent is
 * skipped, unless the host gives it its own text (the fallback for hosts without the qbit tools).
 */
export function textOf(r: RuleRecord, set: RecordSet, ctx: RenderContext, section = "core"): string | undefined {
  const own = r.sections.get(`host:${ctx.host}`);
  const failing = r.needs.filter((n) => !holds(n, ctx));
  if (failing.length > 0 && !(failing.every((n) => n.startsWith("tool:")) && own !== undefined && own !== "omit")) return undefined;
  // A `## module:<name>` section is the text of the core line while that module is on (the base `## core` is the module-off text).
  const variant = section === "core" ? [...ctx.modules].sort().map((m) => r.sections.get(`module:${m}`)).find((t) => t !== undefined) : undefined;
  const text = own !== undefined ? own : variant !== undefined ? variant : r.sections.get(section);
  if (text === undefined || text === "omit") return undefined;
  return expand(text, set, ctx);
}

const byOrder = (a: RuleRecord, b: RuleRecord) => a.order - b.order || a.id.localeCompare(b.id);
const layer = (set: RecordSet, name: RuleRecord["layer"]) => set.records.filter((r) => r.layer === name).sort(byOrder);

/** The core and the one mode paragraph, apart. The core ends with a newline; so does the mode. */
export function renderCoreParts(set: RecordSet, ctx: RenderContext): { core: string; mode: string } {
  const lines: string[] = [];
  for (const name of ["core", "module", "persona"] as const)
    for (const r of layer(set, name)) {
      const t = textOf(r, set, ctx);
      if (t !== undefined) lines.push(t);
    }
  const rows: string[] = [];
  for (const r of layer(set, "core-row")) {
    const t = textOf(r, set, ctx);
    if (t !== undefined) rows.push(t);
  }
  // The first record is the header (title and the rules folder); the rules follow after one blank line.
  let core = lines.length === 0 ? "" : lines[0] + "\n\n" + lines.slice(1).join("\n") + "\n";
  if (rows.length > 0) core += "\n| Situation | Action | Tool |\n|---|---|---|\n" + rows.join("\n") + "\n";
  const modes = layer(set, "mode").map((r) => textOf(r, set, ctx)).filter((t): t is string => t !== undefined);
  return { core, mode: modes.join("\n") + (modes.length > 0 ? "\n" : "") };
}

/** What the model reads for the rules: the core, a newline, the mode paragraph. */
export function renderCore(set: RecordSet, ctx: RenderContext): string {
  const { core, mode } = renderCoreParts(set, ctx);
  return core + "\n" + mode;
}

/** The on-demand files the records write (`task.md`, `test.md`, ...), sorted. */
export function detailFiles(set: RecordSet): string[] {
  return layer(set, "detail").map((r) => r.file!).sort();
}

/** The text of one on-demand file: the `detail` section of its record, snippets expanded, one trailing newline. */
export function renderDetail(set: RecordSet, file: string): string {
  const r = layer(set, "detail").find((x) => x.file === file);
  if (!r) throw new Error(`no record writes ${file}`);
  const text = r.sections.get("detail");
  if (text === undefined) throw new Error(`${r.id} has no detail section`);
  return expand(text, set) + "\n";
}

// ---- tools and roles (unit 1b): what a tool declares and what a worker is told

/** Names of the tools that have a record (`TOOL-<name>`), in record order. */
export function toolRecordNames(set: RecordSet): string[] {
  return layer(set, "tool").map((r) => r.id.slice("TOOL-".length));
}

export interface ToolDeclaration {
  description: string;
  /** The tool's JSON schema as plain data; the caller wraps it with `Type.Unsafe` (Pi accepts it as is: spike 11.1). */
  parameters: Record<string, any>;
}

/** The description (snippets expanded) and the parameters of one tool record. */
export function renderTool(set: RecordSet, name: string): ToolDeclaration {
  const r = layer(set, "tool").find((x) => x.id === `TOOL-${name}`);
  if (!r) throw new Error(`no tool record for ${name}`);
  return { description: expand(r.sections.get("description")!, set), parameters: parseParameters(r.sections.get("parameters")!, r.id) };
}

/**
 * The body of one worker role: its `ROLE-<role>` record, with the `## role:<role>` fragments of the other records written
 * where the body says `{{fragments}}`. A fragment with no such place is an error, never dropped silently. The core is
 * never part of a body (R45).
 */
export function renderRole(set: RecordSet, role: string): string {
  const r = layer(set, "role").find((x) => x.id === `ROLE-${role}`);
  if (!r) throw new Error(`no role record for ${role}`);
  const fragments = set.records
    .filter((x) => x.layer !== "role" && x.sections.has(`role:${role}`))
    .sort((a, b) => LAYER_ORDER(a) - LAYER_ORDER(b) || byOrder(a, b))
    .map((x) => expand(x.sections.get(`role:${role}`)!, set));
  let body = r.sections.get(`role:${role}`)!;
  if (fragments.length > 0) {
    if (!body.includes("{{fragments}}")) throw new Error(`ROLE-${role} has no {{fragments}} place for ${fragments.length} fragment(s)`);
    body = body.replace("{{fragments}}", () => fragments.join("\n"));
  }
  return expand(body.replace("{{fragments}}", ""), set);
}

const LAYER_ORDER = (r: RuleRecord) => LAYERS.indexOf(r.layer);
