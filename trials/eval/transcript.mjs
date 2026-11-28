// Readers for the eval kit (docs/build/phase4/02-eval-kit.md 3.2): a Pi session file or the JSON lines `pi --mode rpc`
// prints, and the guard event log. Pure. They return facts (calls, counts, times); nothing here keeps message text apart
// from the last assistant message, which only `finalText` reads and no result ever prints.

const BRIDGE_PREFIX = "mcp__custom-tools__";

/** The tool name as the guards see it: no bridge prefix, lower case. */
export function normalizeTool(name) {
  const s = String(name ?? "");
  return (s.startsWith(BRIDGE_PREFIX) ? s.slice(BRIDGE_PREFIX.length) : s).toLowerCase();
}

/** JSON objects of a JSONL text; anything else is counted and skipped. */
export function readJsonl(raw) {
  const records = [];
  let skipped = 0;
  for (const line of String(raw).split(/\r?\n/)) {
    if (line.trim() === "") continue;
    try {
      const v = JSON.parse(line);
      if (v && typeof v === "object" && !Array.isArray(v)) records.push(v);
      else skipped++;
    } catch {
      skipped++;
    }
  }
  return { records, skipped };
}

/** The messages of a session file (`message` entries) or of an RPC stream (`message_end` records), in order. */
export function messagesFrom(raw) {
  const out = [];
  for (const e of readJsonl(raw).records) {
    if ((e.type === "message" || e.type === "message_end") && e.message && typeof e.message === "object") out.push(e.message);
  }
  return out;
}

const timeOf = (t) => (typeof t === "number" ? t : Number.isFinite(Date.parse(t)) ? Date.parse(t) : null);
const textOf = (content) =>
  typeof content === "string" ? content : Array.isArray(content) ? content.filter((b) => b && b.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n") : "";
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/**
 * Facts of a conversation. toolCalls: { name (normalised), args, seq, at (ms of the assistant message), doneAt (ms of its
 * result), isError } in call order. calls: assistant messages with usage. processed: input + cache read + cache write over
 * those messages (the "tokens processed" of trials/results.md). errored: the last assistant message ended in an error or
 * was aborted. finalText: the last assistant message that has text ("" if none).
 */
export function buildTranscript(messages) {
  const toolCalls = [];
  const byId = new Map();
  let calls = 0;
  let processed = 0;
  let finalText = "";
  let lastStop;
  for (const m of messages) {
    if (m.role === "assistant") {
      lastStop = m.stopReason;
      if (m.usage && typeof m.usage === "object") {
        calls++;
        processed += num(m.usage.input) + num(m.usage.cacheRead) + num(m.usage.cacheWrite);
      }
      const t = textOf(m.content);
      if (t.trim() !== "") finalText = t;
      for (const b of Array.isArray(m.content) ? m.content : []) {
        if (b && b.type === "toolCall") {
          const c = { name: normalizeTool(b.name), args: b.arguments ?? {}, seq: toolCalls.length, at: timeOf(m.timestamp), doneAt: null, isError: false };
          toolCalls.push(c);
          if (b.id !== undefined) byId.set(b.id, c);
        }
      }
    } else if (m.role === "toolResult") {
      const c = byId.get(m.toolCallId);
      if (c) {
        c.doneAt = timeOf(m.timestamp);
        c.isError = m.isError === true;
      }
    }
  }
  return { toolCalls, calls, processed, finalText, errored: lastStop === "error" || lastStop === "aborted" };
}

/** Guard events (the event log, one JSON per line); lines that are not events are skipped. */
export function parseEvents(raw) {
  return readJsonl(raw).records.filter((e) => typeof e.guard === "string" && typeof e.outcome === "string");
}

const DIALOGS = ["select", "confirm", "input", "editor"];

/** Counts of an RPC stream: interface questions by method, tool starts, settled runs, messages, skipped lines. */
export function summarizeRpc(raw) {
  const { records, skipped } = readJsonl(raw);
  const ui = { select: 0, confirm: 0, input: 0, editor: 0, other: 0 };
  let toolStarts = 0;
  let settled = 0;
  let messages = 0;
  for (const r of records) {
    if (r.type === "extension_ui_request") ui[DIALOGS.includes(r.method) ? r.method : "other"]++;
    else if (r.type === "tool_execution_start") toolStarts++;
    else if (r.type === "agent_settled") settled++;
    else if (r.type === "message_end") messages++;
  }
  return { ui, toolStarts, settled, messages, skipped };
}
