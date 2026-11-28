// R21, scratch outside the worktree: the test lint (docs/build/wave3/01-wave3.md section 2). No Pi imports.
// A test written with `write` or `edit` that reads git history at a literal commit id, or sets TMPDIR inside the
// worktree, is blocked. Text written by `bash` is not seen.
import type { GuardDef, GuardInput } from "./types.ts";

const TEST_SEGMENTS = new Set(["test", "tests", "__tests__", "e2e", "spec"]);

const slashes = (p: string) => p.replace(/\\/g, "/");
const fold = (root: string, s: string) => (/^[A-Za-z]:/.test(root) ? s.toLowerCase() : s);

/** Path relative to the root when inside it, else the path itself; `/`-separated. */
function relativeTo(root: string, path: string): string {
  const r = slashes(root).replace(/\/+$/, "");
  const p = slashes(path);
  return fold(r, p).startsWith(fold(r, r) + "/") ? p.slice(r.length + 1) : p;
}

/** A path with a test segment, or a name that says it is a test (D44.1). */
export function isTestPath(path: string): boolean {
  const parts = slashes(path).split("/").filter((s) => s !== "");
  const name = (parts[parts.length - 1] ?? "").toLowerCase();
  if (parts.slice(0, -1).some((s) => TEST_SEGMENTS.has(s.toLowerCase()))) return true;
  return name.includes(".test.") || name.includes(".spec.") || /_test\.[^.]+$/.test(name) || name.startsWith("test_");
}

/** The text a `write` or `edit` puts into the file. */
export function writtenText(input: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const key of ["content", "file_text", "newText", "new_text", "new_string"]) {
    const v = input[key];
    if (typeof v === "string") out.push(v);
  }
  if (Array.isArray(input.edits)) {
    for (const e of input.edits) {
      if (!e || typeof e !== "object") continue;
      for (const key of ["newText", "new_text", "new_string"]) {
        const v = (e as Record<string, unknown>)[key];
        if (typeof v === "string") out.push(v);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- literal commit id

const HISTORY = "show|log|diff|cat-file|checkout|rev-parse|rev-list|ls-tree|blame|archive|worktree|switch|restore|merge-base|describe|cherry-pick|reset|diff-tree|format-patch|name-rev|grep|bisect";
const GIT_LINE = new RegExp(`\\bgit\\b[^\\n]{0,160}?\\b(?:${HISTORY})\\b([^\\n]{0,240})`, "gi");
const HEX = /(?<![0-9A-Za-z_])([0-9a-fA-F]{7,40})(?![0-9A-Za-z_])/g;

const looksLikeId = (t: string) => t.length === 40 || (/[0-9]/.test(t) && /[a-fA-F]/.test(t));

/** The first literal commit id on a `git <history subcommand>` line, or undefined. */
export function findCommitId(text: string): string | undefined {
  for (const line of text.matchAll(GIT_LINE)) {
    for (const hex of line[1].matchAll(HEX)) if (looksLikeId(hex[1])) return hex[1];
  }
  return undefined;
}

// ---------------------------------------------------------------- TMPDIR in the worktree

const OUTSIDE = /tmpdir|mkdtemp|mktemp|\/tmp\b|%TEMP%|\$\{?TEMP\b|\$\{?TMPDIR\b/i;
const ROOT_EXPR = /process\.cwd\(\)|__dirname|import\.meta\.(?:dirname|url)|\$\{?PWD\}?|\$\(pwd\)|`pwd`|\$\(git rev-parse|\$\{?(?:PROJECT_ROOT|GIT_ROOT|REPO_ROOT|WORKTREE|ROOT)\}?|\bcwd\b/;

const ASSIGNMENTS: { re: RegExp; shell: boolean }[] = [
  { re: /(?:^|[\s;&|(])(?:export\s+)?TMPDIR=("[^"\n]*"|'[^'\n]*'|[^\s;&|)\n]*)/g, shell: true },
  { re: /(?:process\.env|\benv)\s*(?:\.TMPDIR|\[\s*["']TMPDIR["']\s*\])\s*=\s*([^\n;]+)/g, shell: false },
  { re: /["']?\bTMPDIR["']?\s*:\s*([^\n,}]+)/g, shell: false },
];

/** True when the value, read as a path or an expression, points inside the worktree. */
function insideWorktree(raw: string, shell: boolean, root: string): boolean {
  const value = raw.trim();
  if (value === "") return false;
  const quoted = /^(["'`])(.*)\1/.exec(value);
  const lit = quoted ? quoted[2].trim() : shell ? value : undefined;
  const norm = lit === undefined ? undefined : slashes(lit);
  // an absolute literal is decided by the root alone (the project may itself live under /tmp)
  if (norm !== undefined && (norm.startsWith("/") || /^[A-Za-z]:/.test(norm)) && !norm.includes("$")) {
    const r = slashes(root).replace(/\/+$/, "");
    return fold(r, norm) === fold(r, r) || fold(r, norm).startsWith(fold(r, r) + "/");
  }
  if (OUTSIDE.test(value)) return false;
  if (ROOT_EXPR.test(value)) return true;
  if (norm === undefined) return false; // a bare identifier or call in JS: unknown, allowed
  if (norm === "" || norm.includes("${") || norm.includes("$(")) return false;
  if (norm === "." || norm.startsWith("./")) return true;
  if (norm.startsWith("..") || norm.startsWith("~") || norm.startsWith("$") || norm.startsWith("%") || norm.startsWith("/")) return false;
  return /^[\w.@-][\w./@-]*$/.test(norm); // a bare relative name
}

/** The first TMPDIR assignment whose value is inside the worktree, or undefined. */
export function findWorktreeTmpdir(text: string, projectRoot: string): string | undefined {
  for (const { re, shell } of ASSIGNMENTS) {
    for (const m of text.matchAll(re)) {
      if (insideWorktree(m[1], shell, projectRoot)) return m[0].trim();
    }
  }
  return undefined;
}

// ---------------------------------------------------------------- the guard

function run(g: GuardInput) {
  if (g.tool !== "write" && g.tool !== "edit") return { kind: "allow" as const };
  if (!g.paths.some((p) => isTestPath(relativeTo(g.projectRoot, p)))) return { kind: "allow" as const };
  for (const text of writtenText(g.input)) {
    const id = findCommitId(text);
    if (id !== undefined) {
      return {
        kind: "deny" as const,
        id: "R21",
        reason: `R21 Blocked: this test reads git history at a literal commit id (${id}). Build the history inside the test (a temporary repository outside the worktree) or compare against a file; ids change on rebase and squash.`,
        detail: "commit id",
      };
    }
    if (findWorktreeTmpdir(text, g.projectRoot) !== undefined) {
      return {
        kind: "deny" as const,
        id: "R21",
        reason:
          "R21 Blocked: this test sets TMPDIR inside the worktree. Scratch lives outside it: use the system temporary folder (os.tmpdir()) and never delete anything a worker made.",
        detail: "tmpdir",
      };
    }
  }
  return { kind: "allow" as const };
}

export const R21: GuardDef = { id: "R21", run };
