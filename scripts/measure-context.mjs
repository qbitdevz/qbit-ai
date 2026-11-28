#!/usr/bin/env node
// Context meter: bytes and estimated tokens per layer of what the model receives before the user's task.
// docs/product/product.md section 4.2; build spec docs/build/phase0/01-phase0.md.
//
//   node scripts/measure-context.mjs <session.jsonl | rpc-output.jsonl> [--json]
//   node scripts/measure-context.mjs --static [--module bcdd] [--json]   (--module measures an optional module as on)
//
// Input 1: a Pi session file, or the JSON lines `pi --mode rpc` prints. Both carry the first system message with
//   every prompt section (`preamble`, `tools`, `rules`, `docs`, `addendum`, `project_context`, `skills`, `cwd`, ...)
//   and every tool declaration (`toolsAdded`), plus the first user message and the usage of the first call
//   (docs/session-format.md; docs/rpc.md `message_end`). The meter reads those; it never prints message content.
// Input 2: `--static` measures the layers qbit-ai controls from the repository files, with no session.
//
// Tokens are bytes divided by four, rounded up (the convention of docs/reference/assembly.md). It is an estimate;
// when the session has usage for the first call, that real number is printed beside it.
import { existsSync, readFileSync, readdirSync, statSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const bytes = (s) => Buffer.byteLength(String(s ?? ""), "utf8");
export const estimateTokens = (n) => Math.ceil(n / 4);

/** Names of the tools qbit-ai registers; any other tool of the session is counted as Pi's (or another extension's). */
export const QBIT_TOOL = /^(qbit_|subagent_)/;

// ---------------------------------------------------------------- session reading

/** The messages of a session file or of rpc output, in order. Lines that are not JSON objects are skipped. */
export function readMessages(raw) {
  const messages = [];
  for (const line of String(raw).split(/\r?\n/)) {
    if (line.trim() === "") continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    if (!e || typeof e !== "object") continue;
    if (e.type === "message" && e.message) messages.push(e.message); // session file
    else if (e.type === "message_end" && e.message) messages.push(e.message); // rpc stream
  }
  return messages;
}

const textOf = (content) =>
  typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.filter((b) => b && b.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n")
      : "";

/**
 * Replays the system messages before the first assistant message (what the first call carried): `sections` patch by
 * name (`null` removes), `toolsAdded` and `toolsRemoved` change the declarations (session-format.md).
 */
export function replayLoadout(messages) {
  const sections = {};
  const tools = new Map();
  let forced = "";
  for (const m of messages) {
    if (m.role === "assistant") break;
    if (m.role !== "system") continue;
    if (typeof m.content === "string" && m.content !== "") forced = m.content;
    for (const [name, text] of Object.entries(m.sections ?? {})) {
      if (text === null) delete sections[name];
      else sections[name] = text;
    }
    for (const t of m.toolsAdded ?? []) tools.set(t.name, t);
    for (const t of m.toolsRemoved ?? []) tools.delete(t.name);
  }
  return { sections, tools: [...tools.values()], forced };
}

/** Splits the appended text into the core and the one mode paragraph (`Mode: ...`) that `buildInjection` puts last. */
export function splitAddendum(text) {
  const at = text.lastIndexOf("\nMode: ");
  if (at < 0) return { core: text, mode: "" };
  return { core: text.slice(0, at), mode: text.slice(at) };
}

/** `<skill><name>..</name><description>..</description>` entries of the skills section. */
export function parseSkills(section) {
  const out = [];
  for (const m of section.matchAll(/<skill>([\s\S]*?)<\/skill>/g)) {
    const name = /<name>([\s\S]*?)<\/name>/.exec(m[1])?.[1] ?? "?";
    out.push({ name, bytes: bytes(m[0]) });
  }
  return out;
}

/** `<project_instructions path="..">` entries of the project context section. */
export function parseContextFiles(section) {
  const out = [];
  for (const m of section.matchAll(/<project_instructions path="([^"]*)">([\s\S]*?)<\/project_instructions>/g)) {
    out.push({ path: m[1], bytes: bytes(m[0]) });
  }
  return out;
}

/** The declaration the provider receives for a tool, as JSON: name, description and parameters. */
export const declarationBytes = (t) => bytes(JSON.stringify({ name: t.name, description: t.description, parameters: t.parameters }));

/**
 * Measures one session. Returns { layers, tools, skills, contextFiles, total, firstCall, notes }.
 * Each layer: { id, label, bytes, tokens, source } where source says how it was read.
 */
export function measureSession(raw, opts = {}) {
  const qbitTool = opts.qbitTool ?? QBIT_TOOL;
  const qbitSkills = new Set(opts.qbitSkills ?? []);
  const messages = readMessages(raw);
  const { sections, tools, forced } = replayLoadout(messages);
  const notes = [];
  const layers = [];
  const add = (id, label, n, source) => layers.push({ id, label, bytes: n, tokens: estimateTokens(n), source });
  const sec = (name) => sections[name] ?? "";

  if (forced !== "") notes.push("The session holds a forced (opaque) system prompt; it cannot be split by layer and is counted whole as `forced`.");

  const piParts = ["preamble", "tools", "rules", "docs", "cwd"];
  const known = new Set([...piParts, "addendum", "project_context", "skills"]);
  // Pi wraps each appended section in <name> tags; the tags of `addendum` are Pi's, the text inside is qbit-ai's.
  const unwrap = (t) => t.replace(/^<addendum>\r?\n/, "").replace(/\r?\n<\/addendum>$/, "");
  const addendum = unwrap(sec("addendum"));
  const wrapper = bytes(sec("addendum")) - bytes(addendum);
  add("pi", "Pi's own prompt (preamble, tool list, rules, docs, cwd, tags)", piParts.reduce((n, k) => n + bytes(sec(k)), 0) + wrapper, "sections " + piParts.join(", ") + ", and the addendum tags");
  const { core, mode } = splitAddendum(addendum);
  const isQbitCore = /^\s*# qbit-ai core/.test(core);
  if (sec("addendum") !== "" && !isQbitCore) notes.push("The `addendum` section does not start with `# qbit-ai core`: it is counted as `core` but may not be qbit-ai's text.");
  add("core", "qbit-ai core", bytes(core), "section addendum, before the mode paragraph");
  add("mode", "Mode paragraph", bytes(mode), "section addendum, from the `Mode:` paragraph");

  const toolRows = tools
    .map((t) => ({ name: t.name, owner: qbitTool.test(t.name) ? "qbit" : "pi", bytes: declarationBytes(t), description: bytes(t.description) }))
    .sort((a, b) => b.bytes - a.bytes);
  const toolSum = (owner) => toolRows.filter((t) => t.owner === owner).reduce((n, t) => n + t.bytes, 0);
  add("tools-qbit", "Tool declarations: qbit-ai's", toolSum("qbit"), "toolsAdded, JSON of name, description, parameters");
  add("tools-pi", "Tool declarations: Pi's", toolSum("pi"), "toolsAdded, JSON of name, description, parameters");

  const skills = parseSkills(sec("skills"));
  const skillsOwn = skills.filter((s) => qbitSkills.has(s.name)).reduce((n, s) => n + s.bytes, 0);
  const skillsAll = bytes(sec("skills"));
  add("skills-qbit", "Skills listing: qbit-ai's skills", skillsOwn, "section skills, the entries named by --qbit-skills");
  add("skills-other", "Skills listing: heading and every other skill", skillsAll - skillsOwn, "section skills, the rest");

  const contextFiles = parseContextFiles(sec("project_context"));
  add("context", "Context files (AGENTS.md, CLAUDE.md)", bytes(sec("project_context")), "section project_context");

  const firstUser = messages.find((m) => m.role === "user");
  add("user", "First user message", bytes(textOf(firstUser?.content)), "first user message");

  const other = Object.keys(sections).filter((k) => !known.has(k));
  if (other.length > 0) add("other", `Other sections (${other.join(", ")})`, other.reduce((n, k) => n + bytes(sections[k]), 0), "remaining sections");
  if (forced !== "") add("forced", "Forced system prompt (opaque)", bytes(forced), "system message content");

  const total = layers.reduce((n, l) => n + l.bytes, 0);

  const first = messages.find((m) => m.role === "assistant" && m.usage);
  const u = first?.usage;
  const firstCall = u
    ? {
        provider: first.provider ?? null,
        model: first.model ?? null,
        input: u.input ?? 0,
        cacheRead: u.cacheRead ?? 0,
        cacheWrite: u.cacheWrite ?? 0,
        tokens: (u.input ?? 0) + (u.cacheRead ?? 0) + (u.cacheWrite ?? 0),
      }
    : null;
  if (!firstCall) notes.push("No assistant message with usage: the real first-call tokens are not available.");
  if (messages.every((m) => m.role !== "system")) notes.push("The input has no system message: no prompt or tool layer can be measured.");

  return { layers, tools: toolRows, skills, contextFiles, total: { bytes: total, tokens: estimateTokens(total) }, firstCall, notes };
}

// ---------------------------------------------------------------- repository files (static layers)

const read = (p) => readFileSync(p, "utf8");

/** Every file path under `dir` ending in `.md`, sorted, relative with forward slashes. */
export function markdownFiles(root, dir) {
  const base = join(root, dir);
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".md")) out.push(p.slice(root.length + 1).replace(/\\/g, "/"));
    }
  };
  if (existsSync(base)) walk(base);
  return out;
}

/** `description` of the frontmatter of a skill file: a quoted or plain scalar, or a `>` / `|` block. */
export function frontmatterDescription(text) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (fm === undefined) return undefined;
  const lines = fm.split(/\r?\n/);
  const at = lines.findIndex((l) => /^description:/.test(l));
  if (at < 0) return undefined;
  let value = lines[at].replace(/^description:\s*/, "");
  if (/^[>|][+-]?$/.test(value)) {
    const body = [];
    for (let i = at + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) body.push(lines[i].trim());
    return body.join(value.startsWith(">") ? " " : "\n");
  }
  if (/^".*"$/.test(value)) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (/^'.*'$/.test(value)) return value.slice(1, -1).replace(/''/g, "'");
  return value;
}

/** The skills of the repository: name, frontmatter description, path. */
export function repoSkills(root = repoRoot) {
  return markdownFiles(root, "skills")
    .filter((p) => p.endsWith("/SKILL.md"))
    .map((path) => {
      const text = read(join(root, path));
      const name = /^name:\s*(.+)$/m.exec(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "")?.[1]?.trim();
      return { name: name ?? path.split("/")[1], path, description: frontmatterDescription(text) ?? "" };
    });
}

/**
 * The declaration (description and parameters) of every tool qbit-ai registers, read from the tool records
 * (rules/records/TOOL-<name>.md) without Pi or typebox installed. Map of tool name to { description, parameters }.
 */
export async function toolDeclarations(root = repoRoot) {
  const url = (p) => pathToFileURL(join(root, p)).href;
  const { loadRecordSet } = await import(url("extensions/core/records.ts"));
  const { renderTool, toolRecordNames } = await import(url("extensions/core/render.ts"));
  const set = loadRecordSet(join(root, "rules"));
  return new Map(toolRecordNames(set).map((name) => [name, renderTool(set, name)]));
}

/** The description of every tool qbit-ai registers (from the tool records). Map of tool name to text. */
export async function toolDescriptions(root = repoRoot) {
  return new Map([...(await toolDeclarations(root))].map(([name, d]) => [name, d.description]));
}

/** Names registered with `registerTool` in the extension sources: the completeness check for `toolDescriptions`. */
export function registeredToolNames(root = repoRoot) {
  const names = new Set();
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".ts")) for (const m of read(p).matchAll(/registerTool\(\{\s*name:\s*"([^"]+)"/g)) names.add(m[1]);
    }
  };
  walk(join(root, "extensions"));
  return names;
}

/**
 * What qbit-ai controls. The core and the mode paragraphs are rendered from the rule records (a default Pi session: every tool
 * present, no module, the reference rules path of 22 characters); the on-demand files are the committed files the records write.
 * Returns rows { id, group, label, bytes }.
 */
/** Skills that belong to an optional module: skill name to module name. They are listed only while the module is on. */
export const MODULE_SKILLS = { bcdd: "bcdd" };

/** `modules`: the optional modules to measure as on (names, e.g. ["bcdd"]); none by default, which is a clean install. */
export async function staticLayers(root = repoRoot, modules = []) {
  const on = new Set(modules);
  const rows = [];
  const add = (id, group, label, text) => rows.push({ id, group, label, bytes: bytes(text) });
  const { loadRecordSet } = await import(pathToFileURL(join(root, "extensions/core/records.ts")).href);
  const { contextFor, detailFiles, renderCoreParts } = await import(pathToFileURL(join(root, "extensions/core/render.ts")).href);
  const set = loadRecordSet(join(root, "rules"));
  const tag = on.size === 0 ? "" : `, modules: ${[...on].join(" ")}`;
  add("core", "core", `core, rendered from rules/records (Pi, every tool, organic${tag})`, renderCoreParts(set, contextFor({ mode: "organic", modules: on })).core);
  for (const mode of ["organic", "full-delegation"]) add(`mode:${mode}`, "mode", `mode paragraph ${mode} (rendered${tag})`, renderCoreParts(set, contextFor({ mode, modules: on })).mode);
  const declarations = [...(await toolDeclarations(root))].sort(([a], [b]) => a.localeCompare(b));
  for (const [name, d] of declarations) add(`tool:${name}`, "tool", `${name} description`, d.description);
  // What the provider receives for a tool: name, description and parameters as JSON (the same measure as a session's `tools-qbit` layer).
  for (const [name, d] of declarations) add(`decl:${name}`, "decl", `${name} declaration`, JSON.stringify({ name, description: d.description, parameters: d.parameters }));
  for (const s of repoSkills(root)) if (!(s.name in MODULE_SKILLS) || on.has(MODULE_SKILLS[s.name])) add(`skill:${s.name}`, "skill", `${s.path} frontmatter description`, s.description);
  for (const f of detailFiles(set)) add(`rule:${f}`, "rule", `rules/${f}`, read(join(root, "rules", f)));
  return rows;
}

// ---------------------------------------------------------------- output

const pad = (s, n) => String(s).padEnd(n);
const num = (n) => n.toLocaleString("en-US");

export function formatReport(m) {
  const lines = [];
  lines.push(`${pad("Layer", 62)} ${pad("Bytes", 8)} ${pad("~Tokens", 8)}`);
  for (const l of m.layers) lines.push(`${pad(l.label, 62)} ${pad(num(l.bytes), 8)} ${pad(num(l.tokens), 8)}`);
  lines.push(`${pad("Total measured by layer", 62)} ${pad(num(m.total.bytes), 8)} ${pad(num(m.total.tokens), 8)}`);
  if (m.firstCall) {
    const f = m.firstCall;
    lines.push(`Real first call (${f.provider}/${f.model}): ${num(f.tokens)} tokens (input ${num(f.input)}, cache read ${num(f.cacheRead)}, cache write ${num(f.cacheWrite)}); not explained by the layers: ${num(f.tokens - m.total.tokens)}`);
  }
  lines.push("", "Tool declarations (bytes of the JSON declaration; description alone in brackets)");
  for (const t of m.tools) lines.push(`  ${pad(t.owner, 5)} ${pad(t.name, 20)} ${pad(num(t.bytes), 7)} [${num(t.description)}]`);
  lines.push("", `Skills listed: ${m.skills.length}; context files: ${m.contextFiles.length}`);
  for (const n of m.notes) lines.push(`Note: ${n}`);
  return lines.join("\n");
}

export function formatStatic(rows) {
  return rows.map((r) => `${pad(r.group, 6)} ${pad(r.label, 60)} ${num(r.bytes)}`).join("\n");
}

async function main(argv) {
  const json = argv.includes("--json");
  const args = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--module");
  if (argv.includes("--static")) {
    const modules = argv.flatMap((a, i) => (a.startsWith("--module=") ? [a.slice(9)] : a === "--module" && argv[i + 1] ? [argv[i + 1]] : []));
    const rows = await staticLayers(repoRoot, modules);
    console.log(json ? JSON.stringify(rows, null, 2) : formatStatic(rows));
    return 0;
  }
  if (args.length !== 1) {
    console.error("usage: node scripts/measure-context.mjs <session.jsonl | rpc-output.jsonl> [--json]\n       node scripts/measure-context.mjs --static [--json]");
    return 2;
  }
  const qbitSkills = repoSkills().map((s) => s.name);
  const m = measureSession(readFileSync(args[0], "utf8"), { qbitSkills });
  console.log(json ? JSON.stringify(m, null, 2) : formatReport(m));
  return 0;
}

if (isMainModule(process.argv[1], import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}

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
