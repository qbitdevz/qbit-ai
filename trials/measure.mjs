#!/usr/bin/env node
// Prints one row of measures for a Pi session file (.jsonl). Never prints message content.
//   node trials/measure.mjs [--header] [--json] <session.jsonl>
// Entry shapes: Pi's session-format.md (assistant message usage: input, output, cacheRead,
// cacheWrite). Counts what the file holds as a whole; it does not follow the branch tree.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const HEADER = [
  "| Provider | Model | Calls | First: uncached | First: cache read | First: cache write | Total uncached | Total cache read | Total cache write | Output | Wall s | Text msgs | Text lines | Follow-ups | Skipped lines | Last text chars | Total text chars | Since first user s |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
].join("\n");

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const hasUsage = (u) => u && typeof u === "object";

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.filter((b) => b && b.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n");
}

const nonBlankLines = (s) => s.split(/\r?\n/).filter((l) => l.trim() !== "").length;

/**
 * Measures the text of a session file.
 * calls: assistant messages that carry usage. Totals also include `usage` entries and the usage
 * of compaction and branch summaries, because Pi counts them in the session totals.
 * textLines: non-blank lines of assistant text. userFollowUps: user messages after the first.
 * lastTextChars: characters of the last assistant text message; totalTextChars: of all of them.
 * userSeconds: seconds from the first user message to the last entry (null without a user message).
 * Lines that are not JSON objects are skipped and counted; blank lines are ignored.
 */
export function measureSession(raw) {
  const providers = [];
  const models = [];
  let calls = 0;
  let first = null;
  let totals = null;
  let textMessages = 0;
  let textLines = 0;
  let userMessages = 0;
  let skippedLines = 0;
  let tMin = null;
  let tMax = null;
  let tFirstUser = null;
  let lastTextChars = null;
  let totalTextChars = null;

  const addTotals = (u) => {
    totals ??= { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
    totals.input += num(u.input);
    totals.cacheRead += num(u.cacheRead);
    totals.cacheWrite += num(u.cacheWrite);
    totals.output += num(u.output);
  };

  for (const line of String(raw).split(/\r?\n/)) {
    if (line.trim() === "") continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      skippedLines++;
      continue;
    }
    if (!e || typeof e !== "object" || Array.isArray(e)) {
      skippedLines++;
      continue;
    }
    const t = Date.parse(e.timestamp);
    if (Number.isFinite(t)) {
      if (tMin === null || t < tMin) tMin = t;
      if (tMax === null || t > tMax) tMax = t;
    }
    if (e.type === "message" && e.message && typeof e.message === "object") {
      const m = e.message;
      if (m.role === "user") {
        userMessages++;
        if (tFirstUser === null && Number.isFinite(t)) tFirstUser = t;
      }
      else if (m.role === "assistant") {
        if (m.provider && !providers.includes(m.provider)) providers.push(m.provider);
        if (m.model && !models.includes(m.model)) models.push(m.model);
        if (hasUsage(m.usage)) {
          calls++;
          first ??= { input: num(m.usage.input), cacheRead: num(m.usage.cacheRead), cacheWrite: num(m.usage.cacheWrite) };
          addTotals(m.usage);
        }
        const text = textOf(m.content);
        if (text.trim() !== "") {
          textMessages++;
          textLines += nonBlankLines(text);
          lastTextChars = text.length;
          totalTextChars = (totalTextChars ?? 0) + text.length;
        }
      }
    } else if ((e.type === "usage" || e.type === "compaction" || e.type === "branch_summary") && hasUsage(e.usage)) {
      addTotals(e.usage);
    }
  }

  return {
    provider: providers.length ? providers.join("+") : null,
    model: models.length ? models.join("+") : null,
    calls,
    first,
    totals,
    wallSeconds: tMin === null ? null : Math.round((tMax - tMin) / 1000),
    textMessages,
    textLines,
    userFollowUps: Math.max(0, userMessages - 1),
    skippedLines,
    lastTextChars,
    totalTextChars,
    userSeconds: tFirstUser === null ? null : Math.round((tMax - tFirstUser) / 1000),
  };
}

/** One markdown table row matching HEADER. Missing values print as "-". */
export function formatRow(m) {
  const v = (x) => (x === null || x === undefined ? "-" : String(x));
  const cells = [
    m.provider, m.model, m.calls,
    m.first?.input, m.first?.cacheRead, m.first?.cacheWrite,
    m.totals?.input, m.totals?.cacheRead, m.totals?.cacheWrite, m.totals?.output,
    m.wallSeconds, m.textMessages, m.textLines, m.userFollowUps, m.skippedLines,
    m.lastTextChars, m.totalTextChars, m.userSeconds,
  ];
  return `| ${cells.map(v).join(" | ")} |`;
}

function main(argv) {
  const flags = argv.filter((a) => a.startsWith("--"));
  const files = argv.filter((a) => !a.startsWith("--"));
  if (files.length !== 1) {
    console.error("usage: node trials/measure.mjs [--header] [--json] <session.jsonl>");
    return 1;
  }
  let raw;
  try {
    raw = readFileSync(files[0], "utf8");
  } catch {
    console.error(`cannot read ${files[0]}`);
    return 1;
  }
  const m = measureSession(raw);
  if (flags.includes("--json")) console.log(JSON.stringify(m));
  else {
    if (flags.includes("--header")) console.log(HEADER);
    console.log(formatRow(m));
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
