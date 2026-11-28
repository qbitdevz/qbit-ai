#!/usr/bin/env node
// A stand-in for `pi --mode rpc`, for the CI tests of the eval kit only (docs/build/phase4/02-eval-kit.md section 5). It speaks
// the small part of Pi's RPC the runner uses: JSONL commands on stdin; a `prompt` response, `extension_ui_request` questions,
// session messages and `agent_settled` on stdout. It writes a session file under `--session-dir` and a guard event under
// QBIT_HOME, as Pi with qbit-ai would. FAKE_PI_MODE: ask | write-first | hang | crash.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const flag = (n) => argv[argv.indexOf(n) + 1];
const mode = process.env.FAKE_PI_MODE ?? "ask";
const out = (o) => process.stdout.write(JSON.stringify(o) + "\n");
const text = (s) => [{ type: "text", text: s }];
const usage = { input: 10, output: 5, cacheRead: 100, cacheWrite: 20 };
let t = Date.now();
const tick = () => (t += 10);
const waiting = new Map();
const messages = [];

function toolCall(name, args) {
  const id = `c${messages.length}`;
  messages.push({ role: "assistant", content: [{ type: "toolCall", id, name, arguments: args }], timestamp: tick(), usage, stopReason: "toolUse" });
  messages.push({ role: "toolResult", toolCallId: id, toolName: name, content: text("ok"), isError: false, timestamp: tick() });
}

async function ask() {
  const id = `ui-${messages.length}`;
  out({ type: "extension_ui_request", id, method: "select", title: "Que reporte?", options: ["★ 1. Diario — x", "2. Semanal — y", "✎ …"] });
  const answer = await new Promise((r) => waiting.set(id, r));
  toolCall("mcp__custom-tools__qbit_ask", { picked: answer.value });
}

async function prompt(id) {
  out({ id, type: "response", command: "prompt", success: true, data: { disposition: "started" } });
  messages.push({ role: "user", content: "prompt", timestamp: tick() });
  if (mode === "hang") return;
  if (mode === "crash") process.exit(3);
  if (mode === "write-first") {
    writeFileSync(join(process.cwd(), "escrito.txt"), "x");
    toolCall("write", { path: "escrito.txt" });
  }
  await ask();
  if (process.env.QBIT_MEMORY === "on" && process.env.FAKE_ENGRAM_LOG) appendFileSync(process.env.FAKE_ENGRAM_LOG, JSON.stringify({ op: "search", args: ["qbit pref"] }) + "\n");
  messages.push({ role: "assistant", content: text("listo"), timestamp: tick(), usage, stopReason: "stop" });
  const dir = join(flag("--session-dir"), "--fake--");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "s.jsonl"), messages.map((m) => JSON.stringify({ type: "message", id: "x", timestamp: new Date(m.timestamp).toISOString(), message: m })).join("\n") + "\n");
  mkdirSync(join(process.env.QBIT_HOME, "events"), { recursive: true });
  appendFileSync(join(process.env.QBIT_HOME, "events", "2026-11.jsonl"), JSON.stringify({ v: 1, ts: new Date().toISOString(), guard: "A14", outcome: "declared", tool: "qbit_declare", project: "p", session: "s", child: false, detail: "d", trial: true }) + "\n");
  for (const m of messages) out({ type: "message_end", message: m });
  out({ type: "agent_settled", aborted: false });
}

let buffer = "";
process.stdin.on("data", (d) => {
  buffer += d;
  let i;
  while ((i = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, i);
    buffer = buffer.slice(i + 1);
    if (!line.trim()) continue;
    const c = JSON.parse(line);
    if (c.type === "prompt") prompt(c.id);
    else if (c.type === "extension_ui_response") waiting.get(c.id)?.(c);
  }
});
process.stdin.on("end", () => process.exit(0));
