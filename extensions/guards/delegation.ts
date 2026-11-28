// The wave 2 delegation guards R09, R15, A08 and the result-side checks R08 and R12
// (docs/build/delegation/02-wave2-guards.md). Pure apart from reading the file system. No Pi imports.
import { realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { unitKey } from "../delegation/unit.ts";
import type { GuardDef, GuardInput, GuardResult } from "./types.ts";

export const NOTICE = "[qbit-ai harness notice - not from the user]";
const ALLOW = { kind: "allow" } as const;
const KNOWN_AGENTS = ["explore", "worker", "verify", "review"];
const MAX_SURFACES = 20;
const ROUTINE_TASK_CAP = 2000;

const win = (p: string) => /^[A-Za-z]:/.test(p);
const fold = (root: string, s: string) => (win(root) ? s.toLowerCase() : s);
const slashes = (p: string) => p.replace(/\\/g, "/");

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

function isWriterAgent(g: GuardInput, agent: string | undefined): boolean {
  return agent !== undefined && (agent === "worker" || g.settings.writerAgents.includes(agent));
}

// ---------------------------------------------------------------- surfaces (section 3.2)

type Surface = { ok: true; prefix: string; rel: string } | { ok: false; why: string };

/** A CR, LF, NUL or any other control character: never allowed in an argument that reaches a worker's command line. */
export const hasControl = (s: string): boolean => /[\u0000-\u001f\u007f]/.test(s);

const RESERVED = new Set([".git", "node_modules"]);

/** Relative path of `path` inside `root`, `/`-separated, or undefined when it is outside. */
function insideRoot(root: string, path: string): string | undefined {
  const r = slashes(root).replace(/\/+$/, "");
  const p = slashes(path).replace(/\/+$/, "");
  if (fold(r, p) === fold(r, r)) return "";
  return fold(r, p).startsWith(fold(r, r) + "/") ? p.slice(r.length + 1) : undefined;
}

export function parseSurface(raw: string, projectRoot: string): Surface {
  if (hasControl(raw)) return { ok: false, why: "it holds a control character" };
  for (const seg of slashes(raw).split("/")) {
    if (seg === "" || seg === "." || seg === "..") continue;
    if (RESERVED.has(seg.toLowerCase())) return { ok: false, why: `"${raw}" is inside ${seg.toLowerCase()}` };
    if (/[ .]$/.test(seg)) return { ok: false, why: `"${raw}" has a segment ending in a space or a dot` };
  }
  let s = slashes(raw.trim()).replace(/^\.\//, "");
  if (s === "" || s === "." || s === "/") return { ok: false, why: "it names the whole project" };
  if (isAbsolute(s) || /^[A-Za-z]:/.test(s)) {
    const rel = insideRoot(projectRoot, resolve(s));
    if (rel === undefined) return { ok: false, why: `"${raw}" is outside the project` };
    if (rel === "") return { ok: false, why: "it names the whole project" };
    s = rel;
  }
  const parts = s.split("/").filter((x) => x !== "" && x !== ".");
  if (parts.includes("..")) return { ok: false, why: `"${raw}" has a .. segment` };
  const first = parts.findIndex((p) => /[*?[{]/.test(p));
  if (first === 0) return { ok: false, why: `"${raw}" is a glob with no folder before the wildcard` };
  const prefix = (first < 0 ? parts : parts.slice(0, first)).join("/");
  if (prefix === "") return { ok: false, why: "it names the whole project" };
  return { ok: true, prefix, rel: parts.join("/") };
}

const surfacesOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function overlaps(root: string, a: string, b: string): boolean {
  const x = fold(root, a);
  const y = fold(root, b);
  return x === y || x.startsWith(y + "/") || y.startsWith(x + "/");
}

// ---------------------------------------------------------------- real paths (section 3.3)

/** Real path of `p`; for a file that does not exist yet, the nearest existing folder resolved. */
function realish(p: string): string {
  let cur = resolve(p);
  const rest: string[] = [];
  for (;;) {
    try {
      return slashes(join(realpathSync(cur), ...rest));
    } catch {
      const up = dirname(cur);
      if (up === cur) return slashes(join(cur, ...rest));
      rest.unshift(basename(cur));
      cur = up;
    }
  }
}

const under = (root: string, path: string, dir: string) => fold(root, path).startsWith(fold(root, root.replace(/\/+$/, "") + "/" + dir + "/"));

function allowedForMainAgent(g: GuardInput, path: string): boolean {
  const root = realish(g.projectRoot);
  const real = realish(path);
  if ((under(root, real, "odd") || under(root, real, "bcdd")) && real.toLowerCase().endsWith(".md")) return true;
  const contract = g.settings.contract.path ?? "bcdd/contrato.md";
  const contractReal = realish(isAbsolute(contract) ? contract : join(g.projectRoot, contract));
  return fold(root, real) === fold(root, contractReal);
}

export const PATH_GUARD_REASON = "R09 Blocked: full delegation: give this to a writer (edit surfaces plus a Spec line).";

// ---------------------------------------------------------------- shell writes (section 3.3)

/** `>` or `>>` to something other than `&n` or /dev/null, `tee`, or `sed -i`. */
export function shellWrites(command: string, depth = 0): boolean {
  // the quoted argument after -c / -Command of a shell is itself a command: scan it too
  if (depth < 3) {
    const wrapped = /\b(?:ba|z|da|k|a)?sh\b[^|&;\n]*?\s-[A-Za-z]*c\s+(?:"((?:[^"\\]|\\.)*)"|'([^']*)')|\b(?:pwsh|powershell)(?:\.exe)?\b[^|&;\n]*?\s-Command\s+(?:"((?:[^"\\]|\\.)*)"|'([^']*)')/gi;
    for (const m of command.matchAll(wrapped)) {
      const inner = m[1] ?? m[2] ?? m[3] ?? m[4];
      if (inner !== undefined && shellWrites(inner.replace(/\\(["\\$`])/g, "$1"), depth + 1)) return true;
    }
  }
  // a quoted string is data: an operator inside it writes nothing (a quoted redirect target stays a target)
  const bare = command.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  const c = bare.replace(/\d*>&\d+/g, " ").replace(/\d*>>?\s*\/dev\/null/g, " ");
  return />>?\s*[^\s|&;<>]/.test(c) || /\btee\b/.test(c) || /\bsed\s+(?:-[A-Za-z]*\s+)*-[A-Za-z]*i/.test(c);
}

// ---------------------------------------------------------------- R09

function matchSurface(root: string, surface: string, abs: string): boolean {
  const rel = insideRoot(root, abs);
  if (rel === undefined) return false;
  const s = slashes(surface.trim()).replace(/^\.\//, "").replace(/\/+$/, "");
  if (!/[*?[{]/.test(s)) {
    const a = fold(root, rel);
    const b = fold(root, s);
    return a === b || a.startsWith(b + "/");
  }
  let re = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "*") {
      if (s[i + 1] === "*") {
        i++;
        if (s[i + 1] === "/") {
          i++;
          re += "(?:.*/)?";
        } else re += ".*";
      } else re += "[^/]*";
    } else if (ch === "?") re += "[^/]";
    else re += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, win(root) ? "i" : "").test(rel) || new RegExp(`^${re}/.*$`, win(root) ? "i" : "").test(rel);
}

function deny(id: string, reason: string, detail: string): GuardResult {
  return { kind: "deny", id, reason, detail };
}

function childSurfaces(g: GuardInput): GuardResult {
  if (g.tool !== "write" && g.tool !== "edit") return ALLOW;
  if (g.surfaces === undefined) return ALLOW;
  for (const p of g.paths) {
    // lexical match, and the real path (links resolved) must be inside the surface too
    const realRoot = realish(g.projectRoot);
    const real = realish(p);
    if (!g.surfaces.some((s) => matchSurface(g.projectRoot, s, p) && matchSurface(realRoot, s, real))) {
      return deny("R09", `R09 Blocked: ${p} is outside this worker's allowed edit surfaces (${g.surfaces.join(", ")}).`, "outside surfaces");
    }
  }
  return ALLOW;
}

function disjoint(root: string, a: string[], b: string[]): boolean {
  for (const x of a) {
    const px = parseSurface(x, root);
    for (const y of b) {
      const py = parseSurface(y, root);
      // fail closed: a surface that cannot be parsed might overlap anything
      if (!px.ok || !py.ok || overlaps(root, px.prefix, py.prefix)) return false;
    }
  }
  return true;
}

function admitLaunch(g: GuardInput): GuardResult {
  const agent = str(g.input.agent);
  if (agent === undefined || (!KNOWN_AGENTS.includes(agent) && !g.settings.writerAgents.includes(agent))) {
    return deny("R09", `R09 Refused: unknown agent "${String(g.input.agent)}"; use explore, worker, verify or review.`, "unknown agent");
  }
  const loose = [g.input.agent, g.input.spec, ...(Array.isArray(g.input.skills) ? g.input.skills : []), ...(Array.isArray(g.input.surfaces) ? g.input.surfaces : [])];
  if (loose.some((v) => typeof v === "string" && hasControl(v))) {
    return deny("R09", "R09 Refused: a control character (newline, carriage return or NUL) is not allowed in agent, spec, skills or surfaces.", "control character");
  }
  const spec = (str(g.input.spec) ?? "").trim();
  const task = str(g.input.task) ?? "";
  const cur = g.taskState?.current;
  const level = cur?.level;
  const mode = g.mode ?? "organic";

  if (isWriterAgent(g, agent)) {
    const surfaces = surfacesOf(g.input.surfaces);
    const refuseSurface = (why: string) => deny("R09", `R09 Refused: a writer needs narrow edit surfaces: ${why}.`, "surfaces");
    if (surfaces.length === 0) return refuseSurface("none were given");
    if (surfaces.length > MAX_SURFACES) return refuseSurface(`more than ${MAX_SURFACES} entries`);
    const parsed = surfaces.map((s) => ({ raw: s, p: parseSurface(s, g.projectRoot) }));
    for (const s of parsed) if (!s.p.ok) return refuseSurface(s.p.why);
    for (const r of g.delegation?.running ?? []) {
      for (const s of parsed) {
        if (s.p.ok && r.surfaces.some((o) => {
          const po = parseSurface(o, g.projectRoot);
          return po.ok && overlaps(g.projectRoot, s.p.prefix, po.prefix);
        })) {
          return deny("R09", `R09 Refused: edit surfaces overlap writer ${r.id} (${s.raw}); run them one after the other.`, "overlap");
        }
      }
    }
    if (spec === "") {
      if (level !== "Routine") {
        return deny("R09", "R09 Refused: Tracked and Sensitive work is handed over by reference: give Spec: odd/tasks/<feature>.md, T<k>, S<n>.", "spec required");
      }
      if (Buffer.byteLength(task) > ROUTINE_TASK_CAP) {
        return deny("R09", "R09 Refused: a Routine writer gets a self-contained task of at most 2,000 bytes; put a longer one in a task file.", "routine too long");
      }
      if (mode === "organic" && !g.delegation?.backstop) {
        const others: { surfaces: string[] }[] = [...(g.delegation?.running ?? [])];
        let skippedSelf = false;
        for (const s of g.delegation?.siblings ?? []) {
          if (!skippedSelf && JSON.stringify(s.surfaces) === JSON.stringify(surfaces)) {
            skippedSelf = true;
            continue;
          }
          others.push(s);
        }
        const pair = others.length > 0 && others.every((o) => disjoint(g.projectRoot, surfaces, o.surfaces));
        if (!pair) {
          return deny(
            "R09",
            "R09 Refused: in organic mode do understood work yourself; a writer without a task file is for a full context or for two parallel writers.",
            "organic admission",
          );
        }
      }
    }
    return ALLOW;
  }

  if (agent === "verify") {
    const due = level === "Sensitive" || (cur?.rulesAtStake.length ?? 0) > 0;
    if (!due || spec === "") {
      return deny("R09", "R09 Refused: a verifier runs at Sensitive or with a rule at stake, and reads the task file: give Spec.", "verifier admission");
    }
  }
  if (agent === "review") {
    if (level !== "Sensitive" && g.input.requested !== true) {
      return deny("R09", "R09 Refused: a reviewer runs at Sensitive, or when the user asked for one (requested: true).", "reviewer admission");
    }
    if (spec === "") return deny("R09", "R09 Refused: a reviewer reads the task file: give Spec.", "reviewer admission");
  }
  return ALLOW;
}

function run09(g: GuardInput): GuardResult {
  if (g.isChild) return childSurfaces(g);
  if (g.tool === "subagent_run") return admitLaunch(g);
  if (g.mode !== "full-delegation") return ALLOW;
  if (g.tool === "write" || g.tool === "edit") {
    for (const p of g.paths) if (!allowedForMainAgent(g, p)) return deny("R09", PATH_GUARD_REASON, "path guard");
    return ALLOW;
  }
  if (g.tool === "bash" && g.command !== undefined && shellWrites(g.command)) {
    return {
      kind: "notice",
      id: "R09",
      text: `${NOTICE} R09: full delegation: this command writes files; code goes to a writer.`,
      detail: "shell write",
    };
  }
  return ALLOW;
}

export const R09: GuardDef = { id: "R09", run: run09 };

// ---------------------------------------------------------------- R15

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function run15(g: GuardInput): GuardResult {
  if (g.isChild || g.tool !== "subagent_run") return ALLOW;
  const agent = str(g.input.agent);
  const covered = agent === "worker" || agent === "verify" || agent === "review" || isWriterAgent(g, agent);
  if (!covered) return ALLOW;
  const spec = (str(g.input.spec) ?? "").trim();
  if (spec !== "") {
    const first = spec.split(",")[0].trim();
    const abs = resolve(g.projectRoot, first);
    const real = realish(abs);
    const realRoot = realish(g.projectRoot);
    if (first === "" || insideRoot(g.projectRoot, abs) === undefined || insideRoot(realRoot, real) === undefined || !isFile(abs)) {
      return deny("R15", `R15 Refused: Spec must name an existing task file (odd/tasks/<feature>.md); "${first}" is not a file.`, "spec not a file");
    }
  }
  if (isWriterAgent(g, agent)) {
    const iface = g.taskState?.current?.interface;
    const task = str(g.input.task) ?? "";
    if (iface !== undefined && iface !== "none" && !(task.includes("design/system.md") && task.includes("interface-design"))) {
      return deny(
        "R15",
        "R15 Refused: this task has an interface; the brief names design/system.md and the interface-design skill path.",
        "interface brief",
      );
    }
  }
  return ALLOW;
}

export const R15: GuardDef = { id: "R15", run: run15 };

// ---------------------------------------------------------------- A08

function run08(g: GuardInput): GuardResult {
  if (g.isChild || g.tool !== "subagent_run") return ALLOW;
  const agent = str(g.input.agent);
  if (agent === undefined) return ALLOW;
  const hit = g.delegation?.continuable(unitKey(agent, str(g.input.spec), str(g.input.task)));
  if (!hit) return ALLOW;
  return deny(
    "A08",
    `A08 Refused: this unit was cut off (run ${hit.id}, ${hit.status}). Ask the user, then continue it with subagent_continue ${hit.id}; do not relaunch it.`,
    hit.status,
  );
}

export const A08: GuardDef = { id: "A08", run: run08 };

// ---------------------------------------------------------------- R08 and R12 (tool_result side)

export type ResultCheck = { id: "R08" | "R12"; text: string; detail: string };

const LOOKUP_TOOLS = new Set(["read", "grep", "find", "ls"]);
const SHELL_LOOKUP = /^\s*(?:(?:rg|grep|find|ls|cat|head|tail)\b|git\s+grep\b)/;
export const LOOKUP_LIMIT = 3;
export const LOOKUP_BYTES = 40_000;
export const BACKSTOP_TOKENS = 150_000;

export function isLookup(tool: string, input: Record<string, unknown>): boolean {
  if (LOOKUP_TOOLS.has(tool) || tool.includes("codegraph")) return true;
  return tool === "bash" && typeof input.command === "string" && SHELL_LOOKUP.test(input.command);
}

/** Per-session counters of R08 and the R12 line. */
export function createTracker() {
  let lookups = 0;
  let bytes = 0;
  let noticed = false;
  let armed = false;
  let backstop = false;

  const newRequest = () => {
    lookups = 0;
    bytes = 0;
    noticed = false;
  };

  const check = (a: {
    tool: string;
    input: Record<string, unknown>;
    paths: string[];
    text: string;
    isError: boolean;
    projectRoot: string;
    mode: "organic" | "full-delegation";
    declaredThisRequest: boolean;
    r08: boolean;
    r12: boolean;
    usage?: { tokens?: number | null; contextWindow?: number | null } | null;
  }): ResultCheck[] => {
    const out: ResultCheck[] = [];
    if (a.r08 && !a.isError && isLookup(a.tool, a.input) && !(a.mode === "organic" && a.declaredThisRequest)) {
      const doc = a.paths.length > 0 && a.paths.every((p) => {
        const rel = insideRoot(a.projectRoot, p);
        return rel !== undefined && (/^odd(\/|$)/.test(fold(a.projectRoot, rel)) || /^bcdd(\/|$)/.test(fold(a.projectRoot, rel)));
      });
      if (!doc) {
        lookups += 1;
        bytes += Buffer.byteLength(a.text);
        if (!noticed && (lookups > LOOKUP_LIMIT || bytes > LOOKUP_BYTES)) {
          noticed = true;
          out.push({
            id: "R08",
            text: `${NOTICE} R08: ${lookups} lookups, ${bytes} bytes in this request. Decide now, or use one explorer (subagent_run agent "explore").`,
            detail: `${lookups} lookups ${bytes} bytes`,
          });
        }
      }
    }
    const u = a.usage;
    if (a.r12 && u && typeof u.tokens === "number") {
      const line = Math.min(BACKSTOP_TOKENS, typeof u.contextWindow === "number" && u.contextWindow > 0 ? 0.15 * u.contextWindow : BACKSTOP_TOKENS);
      if (u.tokens >= line) {
        backstop = true;
        if (!armed) {
          armed = true;
          out.push({
            id: "R12",
            text: `${NOTICE} R12: context at ${u.tokens} tokens. Delegate the next independent unit to a writer; do not stop the work on this account.`,
            detail: String(u.tokens),
          });
        }
      } else {
        armed = false;
        backstop = false;
      }
    }
    return out;
  };

  return { newRequest, check, backstop: () => backstop };
}

export type Tracker = ReturnType<typeof createTracker>;
