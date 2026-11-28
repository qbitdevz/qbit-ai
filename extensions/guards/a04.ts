// A04, the contract guard (docs/build/wave1/05-contract-guard.md). No Pi imports.
// Reads the bcdd contract, checks what a new task file cites, reopened task files and a moved contract.
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { isClosed, readTaskFile } from "./task-state.ts";
import type { GuardDef, GuardInput, GuardResult } from "./types.ts";

type Entry = { state: string };
type Contract = { path: string; version: number; draft: boolean; rules: Map<string, Entry>; reqs: Map<string, Entry> };
type Loaded = { kind: "none" } | { kind: "off"; notice?: string; detail?: string; outcome?: "notice" | "error" } | { kind: "ok"; contract: Contract };
type SessionState = { off: boolean; draftNoticed: boolean };

const ALLOW = { kind: "allow" } as const;
const sessions = new WeakMap<object, SessionState>();
const byProject = new Map<string, SessionState>();

function sessionOf(input: GuardInput): SessionState {
  if (input.taskState) {
    let s = sessions.get(input.taskState);
    if (!s) sessions.set(input.taskState, (s = { off: false, draftNoticed: false }));
    return s;
  }
  let s = byProject.get(input.projectRoot);
  if (!s) byProject.set(input.projectRoot, (s = { off: false, draftNoticed: false }));
  return s;
}

const norm = (s: string) => s.replace(/[*_`]/g, "").trim().toLowerCase();
const DEAD = new Set(["descartado", "descartada", "discarded"]);
const REQ_OK = new Set(["acordado", "agreed", "vigente", "in force", "entregado", "delivered"]);
const INDEX_KEYS = ["indice", "índice", "index", "modulos", "módulos", "modules"];

const contractPath = (input: GuardInput) => {
  const p = input.settings.contract.path ?? "bcdd/contrato.md";
  return isAbsolute(p) ? p : join(input.projectRoot, p);
};

function section(lines: string[], num: number): string[] | undefined {
  const start = lines.findIndex((l) => new RegExp(`^##\\s+${num}\\.`).test(l));
  if (start < 0) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^##\s/.test(l));
  return end < 0 ? rest : rest.slice(0, end);
}

/** The first table of a section, found by column names; undefined when absent or without ID and state columns. */
function table(sec: string[] | undefined): Map<string, Entry> | undefined {
  if (!sec) return undefined;
  const rows = sec.filter((l) => l.trim().startsWith("|")).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  if (rows.length === 0) return undefined;
  const head = rows[0].map(norm);
  const id = head.indexOf("id");
  const st = head.findIndex((h) => h === "estado" || h === "state" || h === "status");
  if (id < 0 || st < 0) return undefined;
  const out = new Map<string, Entry>();
  for (const r of rows.slice(1)) {
    if (r.every((c) => /^:?-+:?$/.test(c))) continue;
    const key = (r[id] ?? "").replace(/[*`]/g, "").trim();
    if (key) out.set(key, { state: (r[st] ?? "").replace(/[*`]/g, "").trim() });
  }
  return out;
}

function load(input: GuardInput, st: SessionState): Loaded {
  if (st.off) return { kind: "off" };
  const path = contractPath(input);
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { kind: "none" };
    return fail(st, path, (e as Error).message);
  }
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") return fail(st, path, "no frontmatter");
  const close = lines.indexOf("---", 1);
  if (close < 0) return fail(st, path, "frontmatter is not closed");
  const fm = new Map<string, string>();
  for (const l of lines.slice(1, close)) {
    const m = /^([^:#\s][^:]*):\s*(.*)$/.exec(l);
    if (m) fm.set(m[1].trim().toLowerCase(), m[2].trim());
  }
  const tipo = norm(fm.get("tipo") ?? fm.get("type") ?? "");
  if (INDEX_KEYS.some((k) => fm.has(k)) || tipo === "indice" || tipo === "índice" || tipo === "index") {
    return indexOff(st, path);
  }
  const version = /^\d+$/.test(fm.get("version") ?? "") ? Number(fm.get("version")) : undefined;
  if (version === undefined) return fail(st, path, "no integer version in the frontmatter");
  const body = lines.slice(close + 1);
  const rules = table(section(body, 3));
  const reqs = table(section(body, 4));
  if (!reqs && isModuleIndex(body)) return indexOff(st, path);
  if (!rules) return fail(st, path, "no table in section 3");
  if (!reqs) return fail(st, path, "no table in section 4");
  return { kind: "ok", contract: { path, version, draft: norm(fm.get("estado") ?? "") === "borrador", rules, reqs } };
}

function fail(st: SessionState, path: string, what: string): Loaded {
  st.off = true;
  return {
    kind: "off",
    notice: `Notice: ${path} could not be read (${what}); the contract check is off for this session.`,
    detail: what,
    outcome: "error",
  };
}

/**
 * An index contract as the bcdd skill writes it (references/redaccion.md, "Proyectos grandes"):
 * no requirements table, and a table whose header has a module column.
 */
function isModuleIndex(body: string[]): boolean {
  return body.some((l) => /^\s*\|/.test(l) && /\|\s*(m[oó]dulo|module)s?\s*\|/i.test(l));
}

function indexOff(st: SessionState, path: string): Loaded {
  st.off = true;
  return {
    kind: "off",
    notice: `Notice: ${path} is an index of module files, which is not checked in wave 1; the contract check is off for this session.`,
    detail: "contract is an index",
  };
}

const headerOf = (text: string) => text.split(/\r?\n## /)[0];

/** Section 3 checks on the header of a task file: the first citation the contract does not allow. */
function checkCites(c: Contract, file: string, text: string): GuardResult | undefined {
  const head = headerOf(text);
  if (/^Exempt:/m.test(head)) return undefined;
  const line = /^Requirement:[ \t]*([^\r\n]*)/m.exec(head);
  if (!line) return undefined;
  for (const id of [...new Set(line[1].match(/\b(?:REQ|RN)-\d+\b/g) ?? [])]) {
    const entry = (id.startsWith("REQ") ? c.reqs : c.rules).get(id);
    const state = entry && norm(entry.state);
    let what: string | undefined;
    if (!entry) what = "is not in the contract";
    else if (id.startsWith("REQ") ? !REQ_OK.has(state!) : DEAD.has(state!)) what = `is "${entry.state}"`;
    if (what) {
      return {
        kind: "deny",
        id: "A04",
        reason: `A04 Blocked: ${file} cites ${id}, which ${what}. Update the contract first with the bcdd skill, or mark the task Exempt if it is a bug fix, refactor or internal technical work.`,
        detail: entry ? `${id} is ${entry.state}` : `${id} not in the contract`,
      };
    }
  }
  return undefined;
}

const lowerIfWindows = (root: string, s: string) => (/^[A-Za-z]:/.test(root) ? s.toLowerCase() : s);

/** Project-relative path with `/`, or undefined when outside the project. */
function relOf(input: GuardInput, path: string): string | undefined {
  const root = input.projectRoot.replace(/\/+$/, "");
  const p = path.replaceAll("\\", "/");
  const prefix = lowerIfWindows(root, root) + "/";
  return lowerIfWindows(root, p).startsWith(prefix) ? p.slice(prefix.length) : undefined;
}

const taskFileRel = (rel: string | undefined) => (rel !== undefined && /^odd\/tasks\/.+\.md$/i.test(rel) ? rel : undefined);

function logLines(text: string): string[] {
  const m = /^## Log[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text);
  return m ? m[1].split(/\r?\n/).filter((l) => /^L\d+\b/.test(l)) : [];
}

function newTextOf(input: GuardInput, old: string): string | undefined {
  if (input.tool === "write") return typeof input.input.content === "string" ? input.input.content : undefined;
  const raw = Array.isArray(input.input.edits) ? input.input.edits : [input.input];
  let text = old;
  for (const e of raw as Record<string, unknown>[]) {
    if (typeof e?.oldText !== "string" || typeof e.newText !== "string") return undefined;
    if (!text.includes(e.oldText)) return undefined;
    text = text.replace(e.oldText, () => e.newText as string);
  }
  return text;
}

const versionsIn = (s: string) => [...s.matchAll(/contract:?\s*v(\d+)/gi)].map((m) => Number(m[1]));

function reopen(c: Contract, file: string, old: string, next: string): GuardResult | undefined {
  const oldLog = new Set(logLines(old));
  const added = logLines(next).filter((l) => !oldLog.has(l));
  const changes = added.filter((l) => /client change/i.test(l));
  const reopened = changes.length > 0 || (isClosed(old) && !isClosed(next));
  if (!reopened) return undefined;
  const last = Math.max(0, ...versionsIn(old));
  const must = changes.length > 0 ? changes : added;
  const ok = must.length > 0 && must.every((l) => Math.max(0, ...versionsIn(l)) > last);
  if (!ok) {
    return {
      kind: "deny",
      id: "A04",
      reason: `A04 Blocked: a client change cites the contract version it comes from, higher than v${last}. Update the contract first with the bcdd skill (D12.4).`,
      detail: "client change without higher version",
    };
  }
  return checkCites(c, file, next);
}

function run(input: GuardInput): GuardResult {
  if (input.isChild) return ALLOW;
  const writer =
    input.tool === "subagent_run" &&
    typeof input.input.agent === "string" &&
    input.settings.writerAgents.includes(input.input.agent);
  const writes = input.tool === "write" || input.tool === "edit";
  if (!writes && !writer) return ALLOW;

  const st = sessionOf(input);
  const loaded = load(input, st);
  if (loaded.kind === "none") return ALLOW;
  if (loaded.kind === "off") {
    return loaded.notice ? { kind: "notice", id: "A04", text: loaded.notice, detail: loaded.detail, outcome: loaded.outcome } : ALLOW;
  }
  const c = loaded.contract;

  // A moved contract (section 4).
  const taskFile = input.task?.file;
  let headerV: number | undefined;
  if (taskFile) {
    const t = readTaskFile(input.projectRoot, taskFile);
    const m = t === undefined ? null : /^Contract:[ \t]*v(\d+)/m.exec(headerOf(t));
    headerV = m ? Number(m[1]) : undefined;
  }
  if (taskFile && headerV !== undefined && headerV !== c.version) {
    const same = (a: string, b: string) =>
      lowerIfWindows(input.projectRoot, a.replaceAll("\\", "/")) === lowerIfWindows(input.projectRoot, b.replaceAll("\\", "/"));
    const exempt = (p: string) => {
      const rel = relOf(input, p);
      return (rel !== undefined && /^(odd|bcdd)\//i.test(rel)) || same(p, c.path);
    };
    if (writer || (input.paths.length > 0 && input.paths.some((p) => !exempt(p)))) {
      return {
        kind: "deny",
        id: "A04",
        reason: `A04 Blocked: the contract is now v${c.version} and ${taskFile} was checked against v${headerV}. Re-read the requirements it cites, then set "Contract: v${c.version}" in its header.`,
        detail: `contract v${c.version}, task v${headerV}`,
      };
    }
  }
  if (!writes) return ALLOW;

  // Creating or reopening a task file (sections 3, 4).
  for (const p of input.paths) {
    const file = taskFileRel(relOf(input, p));
    if (!file) continue;
    const old = existsSync(join(input.projectRoot, file)) ? readTaskFile(input.projectRoot, file) : undefined;
    if (old === undefined) {
      if (input.tool !== "write" || typeof input.input.content !== "string") continue;
      const verdict = checkCites(c, file, input.input.content);
      if (verdict) return verdict;
      if (c.draft && !st.draftNoticed) {
        st.draftNoticed = true;
        return {
          kind: "notice",
          id: "A04",
          text: "Notice: the contract is a draft; ask the owner for one line approving this before building.",
          detail: "contract borrador",
        };
      }
      continue;
    }
    const next = newTextOf(input, old);
    if (next === undefined) continue;
    const verdict = reopen(c, file, old, next);
    if (verdict) return verdict;
  }
  return ALLOW;
}

/** A module guard: it runs only while the bcdd module is on (docs/build/phase4/03-method-module.md 3.2). */
export const A04: GuardDef = { id: "A04", module: "bcdd", run };
