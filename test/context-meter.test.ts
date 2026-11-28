// The context meter (scripts/measure-context.mjs). Fixtures are synthetic and built here; the shapes are Pi's
// session-format.md (system message with `sections` and `toolsAdded`) and the rpc `message_end` event.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import {
  bytes, estimateTokens, formatReport, frontmatterDescription, measureSession, parseContextFiles, parseSkills, readMessages, replayLoadout, splitAddendum,
  staticLayers,
} from "../scripts/measure-context.mjs";

const root = resolve(import.meta.dirname, "..");
const CORE = "# qbit-ai core\n\nR01 Read-only by default.\n";
const MODE = "Mode: organic. Do understood work yourself.\n";
const tool = (name: string, description: string) => ({ name, description, parameters: { type: "object", properties: {} } });

function fixture(over: Record<string, unknown> = {}) {
  return {
    sections: {
      preamble: "You are a coding assistant.",
      tools: "<tools>\n- read: Read file contents\n</tools>",
      rules: "<rules>\n- Be concise\n</rules>",
      docs: "<docs>\nPi documentation\n</docs>",
      addendum: `<addendum>\n${CORE}\n${MODE}</addendum>`,
      project_context: '<project_context>\nProject-specific:\n\n<project_instructions path="/p/AGENTS.md">\nUse tabs.\n</project_instructions>\n</project_context>',
      skills: "<skills>\nheading\n<available_skills>\n  <skill>\n    <name>interface-design</name>\n    <description>d</description>\n  </skill>\n  <skill>\n    <name>other</name>\n    <description>o</description>\n  </skill>\n</available_skills>\n</skills>",
      cwd: "<cwd>\n/p\n</cwd>",
      ...(over.sections as object),
    },
    toolsAdded: [tool("read", "Read a file."), tool("qbit_ask", "Ask the user."), tool("subagent_run", "Start a worker.")],
  };
}

const system = (f: ReturnType<typeof fixture>) => ({ role: "system", content: "", sections: f.sections, toolsAdded: f.toolsAdded, timestamp: 1 });
const user = (text: string) => ({ role: "user", content: [{ type: "text", text }], timestamp: 2 });
const assistant = { role: "assistant", provider: "p", model: "m", content: [], usage: { input: 2, cacheRead: 100, cacheWrite: 300 }, timestamp: 3 };
const sessionFile = (msgs: object[]) => msgs.map((m, i) => JSON.stringify({ type: "message", id: String(i), parentId: null, timestamp: "t", message: m })).join("\n");
const rpcStream = (msgs: object[]) => msgs.map((m) => JSON.stringify({ type: "message_end", message: m })).join("\n");

const layer = (r: any, id: string) => r.layers.find((l: any) => l.id === id);

test("M1 bytes are UTF-8 bytes and tokens are bytes over four, rounded up", () => {
  assert.equal(bytes("é"), 2);
  assert.equal(bytes(undefined), 0);
  assert.equal(estimateTokens(5965), 1492);
  assert.equal(estimateTokens(0), 0);
});

test("M2 a session file gives bytes per layer, split at the Mode paragraph, with qbit's tools told from Pi's", () => {
  const raw = sessionFile([system(fixture()), user("do it"), assistant]);
  const r = measureSession(raw, { qbitSkills: ["interface-design"] });
  assert.equal(layer(r, "core").bytes, bytes(CORE));
  assert.equal(layer(r, "mode").bytes, bytes("\n" + MODE.trimEnd()));
  assert.equal(layer(r, "user").bytes, bytes("do it"));
  assert.equal(layer(r, "tools-pi").bytes, r.tools.find((t: any) => t.name === "read").bytes);
  assert.equal(layer(r, "tools-qbit").bytes, r.tools.filter((t: any) => t.owner === "qbit").reduce((n: number, t: any) => n + t.bytes, 0));
  assert.deepEqual(r.tools.map((t: any) => `${t.owner}:${t.name}`).sort(), ["pi:read", "qbit:qbit_ask", "qbit:subagent_run"]);
  assert.ok(layer(r, "skills-qbit").bytes > 0 && layer(r, "skills-other").bytes > 0);
  assert.equal(layer(r, "skills-qbit").bytes + layer(r, "skills-other").bytes, bytes(fixture().sections.skills));
  assert.equal(layer(r, "context").bytes, bytes(fixture().sections.project_context));
  assert.deepEqual(r.firstCall, { provider: "p", model: "m", input: 2, cacheRead: 100, cacheWrite: 300, tokens: 402 });
  assert.equal(r.total.bytes, r.layers.reduce((n: number, l: any) => n + l.bytes, 0));
});

test("M3 the rpc stream (message_end events) gives the same numbers as the session file", () => {
  const msgs = [system(fixture()), user("do it"), assistant];
  const a = measureSession(sessionFile(msgs));
  const b = measureSession(rpcStream(msgs) + "\n" + JSON.stringify({ type: "agent_end" }) + "\nnot json");
  assert.deepEqual(b.layers, a.layers);
});

test("M4 a later system message patches sections and tools before the first call; one after it is ignored", () => {
  const patch = { role: "system", content: "", sections: { cwd: null, rules: "<rules>\n- Another\n</rules>" }, toolsRemoved: [{ name: "read" }], toolsAdded: [tool("bash", "Run.")], timestamp: 1 };
  const late = { role: "system", content: "", sections: { docs: "x".repeat(1000) }, timestamp: 9 };
  const out = replayLoadout(readMessages(sessionFile([system(fixture()), patch, user("hi"), assistant, late])));
  assert.equal(out.sections.cwd, undefined);
  assert.equal(out.sections.rules, "<rules>\n- Another\n</rules>");
  assert.equal(out.sections.docs.length < 100, true);
  assert.deepEqual(out.tools.map((t: any) => t.name).sort(), ["bash", "qbit_ask", "subagent_run"]);
});

test("M5 a session with no system message, no usage or no core says so instead of inventing numbers", () => {
  const none = measureSession(sessionFile([user("hi")]));
  assert.equal(none.firstCall, null);
  assert.equal(layer(none, "core").bytes, 0);
  assert.ok(none.notes.some((n: string) => /no system message/.test(n)));
  assert.ok(none.notes.some((n: string) => /usage/.test(n)));
  const foreign = measureSession(sessionFile([system(fixture({ sections: { addendum: "<addendum>\nSomething else\n</addendum>" } })), user("x")]));
  assert.ok(foreign.notes.some((n: string) => /does not start with `# qbit-ai core`/.test(n)));
});

test("M6 a forced system prompt is reported whole and unsplit; unknown sections are counted as other", () => {
  const forced = measureSession(sessionFile([{ role: "system", content: "z".repeat(500), timestamp: 1 }, user("x")]));
  assert.equal(layer(forced, "forced").bytes, 500);
  assert.ok(forced.notes.some((n: string) => /forced/.test(n)));
  const custom = measureSession(sessionFile([system(fixture({ sections: { extra: "<extra>\nabc\n</extra>" } })), user("x")]));
  assert.equal(layer(custom, "other").bytes, bytes("<extra>\nabc\n</extra>"));
});

test("M7 the parsers read skill entries, context files, the mode split and a frontmatter description", () => {
  assert.deepEqual(parseSkills(fixture().sections.skills).map((s: any) => s.name), ["interface-design", "other"]);
  assert.deepEqual(parseContextFiles(fixture().sections.project_context).map((c: any) => c.path), ["/p/AGENTS.md"]);
  assert.deepEqual(splitAddendum("core text\nMode: x"), { core: "core text", mode: "\nMode: x" });
  assert.deepEqual(splitAddendum("no mode here"), { core: "no mode here", mode: "" });
  assert.equal(frontmatterDescription('---\nname: a\ndescription: "Use when it\'s needed."\n---\nbody'), "Use when it's needed.");
  assert.equal(frontmatterDescription("---\nname: a\ndescription: >\n  one\n  two\n---\n"), "one two");
  assert.equal(frontmatterDescription("---\nname: a\n---\n"), undefined);
});

test("M8 the report prints a row per layer and the real first-call tokens, and never message content", () => {
  const text = formatReport(measureSession(sessionFile([system(fixture()), user("a secret request"), assistant])));
  for (const label of ["qbit-ai core", "Mode paragraph", "Tool declarations: qbit-ai's", "Tool declarations: Pi's", "First user message", "Real first call"]) assert.ok(text.includes(label), label);
  assert.ok(!text.includes("a secret request"));
  assert.ok(!text.includes("Read-only by default"));
});

test("M9 --static measures this repository's own layers and the command line works", async () => {
  const rows = await staticLayers(root);
  assert.ok(rows.some((r: any) => r.id === "core" && r.bytes > 0));
  assert.ok(rows.some((r: any) => r.id === "tool:qbit_declare" && r.bytes > 0));
  const r = spawnSync(process.execPath, [resolve(root, "scripts", "measure-context.mjs"), "--static"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /core, rendered from rules\/records/);
  assert.doesNotMatch(r.stdout, /rules\/core\.md/);
  assert.match(r.stdout, /^decl\s+qbit_declare declaration/m);
  const bad = spawnSync(process.execPath, [resolve(root, "scripts", "measure-context.mjs")], { encoding: "utf8" });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /usage/);
});
