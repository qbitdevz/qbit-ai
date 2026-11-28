// R44: the shell guard (docs/build/wave1/02-shell-guard.md). Pure apart from reading the open task
// file, checking a backup path and running `git` through injectable functions. No Pi imports.
//
// Ported from gentle-pi 5.0.0 (D36):
//   - lib/destructive-command-guard.ts (the recognition rules for rm, find, git, psql family, sh -c, eval)
//   - tests/destructive-command-guard.test.ts (see test/guards-r44-port.test.ts)
// and, with it, the command reading in r44-parse.ts.
// Copyright (c) 2025 Mario Zechner. MIT License.
//
// Differences from the source (the specification wins, D34 and D35):
//   - The result is a verdict of the foundation (deny, confirm, notice), not a match list; hard denies
//     (section 3) are a separate guard, R44_HARD, so they stay on with `guards.R44: "off"`.
//   - Exact texts and titles of the document; `rm` roots are the document's list (`/`, `/*`, `.`, `..`,
//     `~`, `~/`, `$HOME`, `${HOME}`, drive roots), so `rm -rf ~/foo` confirms instead of being denied.
//   - Added: `+refspec` force push, `--force-if-includes`, `chmod -R 777`, `chown -R`, `git stash
//     drop|clear`, `git checkout -f`, `npm|pnpm|yarn publish`, `pi remove`, `rm --no-preserve-root`.
//   - SQL is a data rewrite (section 5) on the keywords UPDATE, DELETE, DROP, TRUNCATE, ALTER anywhere in
//     the SQL text, also inside string literals, instead of the source's statement-level reading of
//     `DROP/TRUNCATE`, and `DELETE` without a `WHERE`. `-f <file>` and `< file` count as data commands.
//     Migration runners are data commands. Data commands need a "Data change:" line in the task file.
//   - `git push`, `git rebase`, `git commit`, `git branch -D` and the others of section 4 ask; the source
//     only recognised destruction.
//   - Commands inside `$( )`, backticks, `sh -c`, `eval` and `find -exec` are read up to four levels (the
//     source's limit), not one; stricter than section 2 and a superset of it.
//   - Events carry the rule and the first 80 characters of the simple command, secrets cut out (D32).
//   - Not ported: the YOLO temp-scratch waiver and `removalTargets`, the data-argument exemptions, the
//     permission modes, the sensitive-path helpers (those are A12), and the node/test tool bridge.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { simpleCommands, type Simple } from "./r44-parse.ts";
import type { GuardDef, GuardId, GuardInput, GuardNotice, GuardResult, GuardVerdict } from "./types.ts";

const TOOLS = new Set(["bash", "bash_background", "monitor"]);
export const COMMIT_NOTICE_LINES = 400;

export type Match = {
  level: "hard" | "confirm" | "data" | "commit";
  title: string;
  text: string;
  rule: string;
  simple: Simple;
};

// ----- classification ---------------------------------------------------------------------------

const slug = (title: string) => title.toLowerCase().replace(/\s+/g, "-");
const GIT_VALUE_OPTIONS = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace"]);
const FORCE_FLAG = /^--force(?:-with-lease|-if-includes)?(?:=|$)|^-[^-]*f/;

function isRootTarget(target: string): boolean {
  if (target === "") return false;
  const s = target.replace(/[\\/]\*+$/, "").replace(/[\\/]+$/, "");
  return s === "" || s === "." || s === ".." || s === "~" || s === "$HOME" || s === "${HOME}" || /^[A-Za-z]:$/.test(s) || /^\/[A-Za-z]$/.test(s);
}

function classifyRm(args: string[]): { level: "hard" | "confirm"; title: string } | undefined {
  const end = args.indexOf("--");
  const flags = (end < 0 ? args : args.slice(0, end)).filter((a) => a.startsWith("-"));
  const recursive = flags.some((a) => /^-[^-]*[rR]/.test(a) || a === "--recursive");
  if (!recursive) return undefined;
  const targets = args.filter((a, i) => (end >= 0 && i > end) || !a.startsWith("-"));
  if (flags.includes("--no-preserve-root") || targets.some(isRootTarget)) return { level: "hard", title: "" };
  return { level: "confirm", title: "Recursive delete" };
}

function classifyGit(args: string[]): { level: "hard" | "confirm" | "commit"; title: string } | undefined {
  let i = 0;
  while (args[i]?.startsWith("-")) {
    const flag = args[i++];
    if (GIT_VALUE_OPTIONS.has(flag)) i++;
  }
  const action = args[i];
  const flags = args.slice(i + 1);
  const force = flags.some((a) => FORCE_FLAG.test(a));
  switch (action) {
    case "reset":
      return flags.includes("--hard") ? { level: "hard", title: "" } : { level: "confirm", title: "Discard changes" };
    case "clean":
      return force ? { level: "hard", title: "" } : { level: "confirm", title: "Discard changes" };
    case "push":
      return force || flags.some((a) => a.startsWith("+")) ? { level: "hard", title: "" } : { level: "confirm", title: "Push" };
    case "rebase":
      return { level: "confirm", title: "Rebase" };
    case "branch":
      if (flags.some((a) => /^-[^-]*D/.test(a)) || (force && flags.some((a) => a === "--delete" || /^-[^-]*d/.test(a)))) {
        return { level: "confirm", title: "Delete branch" };
      }
      return undefined;
    case "restore":
      return { level: "confirm", title: "Discard changes" };
    case "checkout":
      return force || flags.includes("--") ? { level: "confirm", title: "Discard changes" } : undefined;
    case "stash":
      return flags[0] === "drop" || flags[0] === "clear" ? { level: "confirm", title: "Discard changes" } : undefined;
    case "commit":
      return { level: "commit", title: "Commit" };
    default:
      return undefined;
  }
}

const SQL_TOOLS = new Set(["psql", "mysql", "mariadb", "sqlite3"]);
const SQL_WORDS = /\b(?:UPDATE|DELETE|DROP|TRUNCATE|ALTER)\b/i;

function isSqlRewrite(s: Simple): boolean {
  const texts: string[] = [];
  let file = false;
  for (let i = 0; i < s.args.length; i++) {
    const a = s.args[i];
    if (a === "-f" || a === "--file" || a.startsWith("--file=")) file = true;
    else if (a === "<" || (a.startsWith("<") && !a.startsWith("<<"))) file = true;
    else if (["-c", "-e", "--command", "--execute"].includes(a)) {
      if (s.args[i + 1] !== undefined) texts.push(s.args[++i]);
    } else if (/^--(?:command|execute)=/.test(a)) texts.push(a.replace(/^--(?:command|execute)=/, ""));
    else if (/^-[ce]./.test(a)) texts.push(a.slice(2));
    else if (!a.startsWith("-") && /\s/.test(a)) texts.push(a);
  }
  if (s.heredoc) texts.push(s.heredoc);
  if (s.piped) texts.push(s.piped);
  return file || texts.some((t) => SQL_WORDS.test(t));
}

function isMigration(s: Simple): boolean {
  let name = s.name;
  let args = s.args;
  const runners = new Set(["npx", "pnpx", "bunx"]);
  const viaExec = ["pnpm", "npm", "yarn", "bun"].includes(name) && ["exec", "dlx", "x"].includes(args[0] ?? "");
  if (runners.has(name) || viaExec) {
    const rest = (viaExec ? args.slice(1) : args).filter((a, i, all) => !a.startsWith("-") || all.slice(0, i).some((b) => !b.startsWith("-")));
    name = (rest[0] ?? "").split("/").at(-1)!.toLowerCase();
    args = rest.slice(1);
  }
  if (name === "alembic") return args.some((a) => a === "upgrade" || a === "downgrade");
  if (name === "prisma") return (args[0] === "migrate" && ["deploy", "reset", "dev"].includes(args[1])) || (args[0] === "db" && args[1] === "push");
  if (name === "drizzle-kit") return args[0] === "push" || args[0] === "migrate";
  if (name === "knex") return (args[0] ?? "").startsWith("migrate:");
  if (/^python[\d.]*$/.test(name)) return args[args.indexOf("manage.py") + 1] === "migrate" && args.includes("manage.py");
  if (name === "rails") return /^db:(?:migrate|rollback|reset)/.test(args[0] ?? "");
  if (name === "sequelize" || name === "sequelize-cli") return (args[0] ?? "").startsWith("db:migrate");
  return false;
}

function classify(s: Simple): Omit<Match, "text" | "simple">[] {
  const out: Omit<Match, "text" | "simple">[] = [];
  const push = (level: Match["level"], title: string, rule: string) => out.push({ level, title, rule });
  const confirm = (title: string) => push("confirm", title, `confirm ${slug(title)}`);
  const { name, args } = s;
  if (name === "rm") {
    const r = classifyRm(args);
    if (r?.level === "hard") push("hard", "", "hard-deny");
    else if (r) confirm(r.title);
  } else if (name === "git") {
    const r = classifyGit(args);
    if (r?.level === "hard") push("hard", "", "hard-deny");
    else if (r?.level === "commit") push("commit", "Commit", "confirm commit");
    else if (r) confirm(r.title);
  } else if (name === "chmod") {
    if (args.some((a) => /^-[^-]*R/.test(a) || a === "--recursive") && args.some((a) => /^0*777$/.test(a) || /^[ugoa]*[+=]rwx$/.test(a))) push("hard", "", "hard-deny");
  } else if (name === "chown") {
    if (args.some((a) => /^-[^-]*R/.test(a) || a === "--recursive")) push("hard", "", "hard-deny");
  } else if (name === "find") {
    const execRm = args.some((a, i) => ["-exec", "-execdir"].includes(a) && (args[i + 1] ?? "").split("/").at(-1) === "rm");
    if (args.includes("-delete") || execRm) confirm("Delete files");
  } else if (name === "npm" || name === "pnpm" || name === "yarn") {
    if (args.find((a) => !a.startsWith("-")) === "publish") confirm("Publish");
  } else if (name === "pi") {
    if (args[0] === "remove") confirm("Remove package");
  }
  if (SQL_TOOLS.has(name) ? isSqlRewrite(s) : isMigration(s)) push("data", "Data change", "data-change");
  return out;
}

/** Every rule that fires on a command line, in order. Pure; no task state. */
export function recognize(command: string): Match[] {
  const matches: Match[] = [];
  for (const simple of simpleCommands(command)) {
    for (const m of classify(simple)) matches.push({ ...m, text: simple.text, simple });
  }
  return matches;
}

// ----- events: detail without secrets -----------------------------------------------------------

/** Cuts everything after `-p`, `--password`, `PGPASSWORD=` and `://user:`. */
export function scrub(text: string): string {
  let cut = text.length;
  for (const re of [/(?:^|\s)-p/, /(?:^|\s)--password/, /PGPASSWORD=/, /:\/\/[^/\s:@]*:/]) {
    const m = re.exec(text);
    if (m) cut = Math.min(cut, m.index + m[0].length);
  }
  return text.slice(0, cut);
}

const detailOf = (rule: string, text: string) => `${rule} ${scrub(text).slice(0, 80)}`;
const hardReason = (text: string) =>
  `R44 Blocked: "${text}" can destroy work and is never run by the agent. If it is really needed, the user runs it themselves.`;

// ----- git (real implementations; tests inject fakes) -------------------------------------------

function runGit(cwd: string, args: string[]): string | undefined {
  try {
    const out = execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "ignore"], timeout: 5000, encoding: "utf8" }).trim();
    return out === "" ? undefined : out;
  } catch {
    return undefined;
  }
}

/** `origin/HEAD`, else `main`, else `master` (section 6). `run` returns git's output or undefined. */
export function resolveDefaultBranch(run: (args: string[]) => string | undefined): string {
  const head = run(["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
  if (head) return head.replace(/^origin\//, "");
  if (run(["rev-parse", "--verify", "--quiet", "refs/heads/main"])) return "main";
  if (run(["rev-parse", "--verify", "--quiet", "refs/heads/master"])) return "master";
  return "main";
}

function realChangedLines(cwd: string, base: string): number | undefined {
  const mergeBase = runGit(cwd, ["merge-base", base, "HEAD"]) ?? base;
  const out = runGit(cwd, ["diff", "--numstat", mergeBase]);
  if (out === undefined) return undefined;
  let total = 0;
  for (const line of out.split("\n")) {
    const [added, deleted] = line.split("\t");
    total += (Number(added) || 0) + (Number(deleted) || 0);
  }
  return total;
}

export type R44Deps = {
  defaultBranch?: (cwd: string) => string;
  currentBranch?: (cwd: string) => string | undefined;
  /** Lines changed (added plus deleted) between the merge base with `base` and the working tree. */
  changedLines?: (cwd: string, base: string) => number | undefined;
};

// ----- data changes -----------------------------------------------------------------------------

type DataLine = { line: string; backup?: string; dryRun?: string; rollback?: string };

function readDataLine(file: string, projectRoot: string): DataLine | undefined {
  let text: string;
  try {
    text = readFileSync(resolve(projectRoot, file), "utf8");
  } catch {
    return undefined;
  }
  const m = /^[ \t]*(Data change:[^\r\n]*)/m.exec(text);
  if (!m) return undefined;
  const line = m[1].trimEnd();
  const out: DataLine = { line };
  for (const part of line.slice("Data change:".length).split("|")) {
    const p = part.trim();
    let f: RegExpExecArray | null;
    if ((f = /^(?:backup|export)\b\s*(.*)$/i.exec(p))) out.backup = f[1].trim();
    else if ((f = /^dry run\b\s*(.*)$/i.exec(p))) out.dryRun = f[1].trim();
    else if ((f = /^rollback\b\s*(.*)$/i.exec(p))) out.rollback = f[1].trim();
  }
  return out;
}

const READ_COMMANDS = new Set(["ls", "cat", "head", "tail", "grep", "rg"]);
function isReadOrTest(s: Simple): boolean {
  const a0 = s.args[0];
  if (READ_COMMANDS.has(s.name)) return true;
  if (s.name === "find") return !s.args.includes("-delete");
  if (s.name === "git") return ["status", "log", "diff", "show"].includes(a0);
  if (s.name === "node") return a0 === "--test";
  if (s.name === "npm" || s.name === "pnpm") return a0 === "test";
  if (s.name === "pytest") return true;
  if (s.name === "go" || s.name === "cargo") return a0 === "test";
  return false;
}

// ----- the guard --------------------------------------------------------------------------------

function makeGuard(hardOnly: boolean, deps: R44Deps): GuardDef {
  const defaultBranchOf = deps.defaultBranch ?? ((cwd: string) => resolveDefaultBranch((a) => runGit(cwd, a)));
  const currentBranchOf = deps.currentBranch ?? ((cwd: string) => runGit(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]));
  const changedLines = deps.changedLines ?? realChangedLines;
  // "First command after Data change asked", by task file. The runner's task state (persisted, read
  // from `input.taskState`) is the record; this set serves callers that pass no task state.
  const asked = new Set<string>();
  // The default branch is read once per session; a guard instance serves one process, so once per root.
  const defaults = new Map<string, string>();
  const defaultBranch = (root: string, cwd: string) => {
    let d = defaults.get(root);
    if (d === undefined) {
      d = defaultBranchOf(cwd);
      defaults.set(root, d);
    }
    return d;
  };

  const run = (input: GuardInput): GuardResult => {
    if (!TOOLS.has(input.tool)) return { kind: "allow" };
    const command = input.command ?? (typeof input.input.command === "string" ? input.input.command : undefined);
    if (command === undefined || command.trim() === "") return { kind: "allow" };
    const matches = recognize(command);

    const hard = matches.find((m) => m.level === "hard");
    if (hard) {
      return { kind: "deny", id: "R44", reason: hardReason(hard.text), detail: detailOf(hard.rule, hard.text) };
    }
    if (hardOnly) return { kind: "allow" };

    const task = input.isChild ? undefined : input.task;
    const deny = (m: Match, reason: string, rule: string): GuardVerdict => ({ kind: "deny", id: "R44", reason, detail: detailOf(rule, m.text) });
    const confirm = (m: Match, title: string, question: string, rule: string): GuardVerdict => ({
      kind: "confirm", id: "R44", title, question, reason: question, detail: detailOf(rule, m.text),
    });
    const ask = (m: Match) => `Run "${m.text}" in ${input.cwd}?`;
    const denies: GuardVerdict[] = [];
    const confirms: GuardVerdict[] = [];
    let commitAllowed = false;

    const dataLine = task ? readDataLine(task.file, input.projectRoot) : undefined;

    for (const m of matches) {
      if (m.level === "confirm") confirms.push(confirm(m, m.title, ask(m), m.rule));
      else if (m.level === "data") {
        const rewrite = `R44 Blocked: "${m.text}" rewrites stored data.`;
        const how = `Add to the task file a "Data change:" line with a backup or export path, a dry run and a rollback, then run it again.`;
        if (!dataLine) {
          denies.push(deny(m, `${rewrite} ${how}`, "data-change missing line"));
          continue;
        }
        const missing = (["backup", "dry run", "rollback"] as const).find(
          (f) => (f === "backup" ? dataLine.backup : f === "dry run" ? dataLine.dryRun : dataLine.rollback) === undefined ||
            (f === "backup" ? dataLine.backup : f === "dry run" ? dataLine.dryRun : dataLine.rollback) === "",
        );
        if (missing) {
          denies.push(deny(m, `${rewrite} The "Data change:" line is missing its ${missing}. ${how}`, `data-change missing ${missing}`));
          continue;
        }
        const backup = dataLine.backup!;
        const path = backup.startsWith("~") ? resolve(homedir(), backup.slice(2)) : resolve(input.projectRoot, backup);
        if (!existsSync(path)) {
          denies.push(deny(m, `R44 Blocked: the backup "${backup}" named in "Data change:" does not exist.`, "data-change backup not found"));
          continue;
        }
        confirms.push(confirm(m, "Data change", `Run "${m.text}" in ${input.cwd}? It rewrites stored data. ${dataLine.line}`, "data-change"));
      } else if (m.level === "commit" && input.vcs === "git") {
        const branch = currentBranchOf(input.cwd) ?? "HEAD";
        const def = defaultBranch(input.projectRoot, input.cwd);
        if (task && task.level !== "Routine" && branch !== def) commitAllowed = true;
        else if (branch === def) confirms.push(confirm(m, "Commit", `Commit directly on the default branch ${branch}?`, "confirm commit"));
        else confirms.push(confirm(m, "Commit", `Commit on ${branch} with no Tracked task file open?`, "confirm commit"));
      }
    }
    if (denies.length > 0) return denies[0];

    // First command after "Data change:" appears (section 5), once per task file.
    let firstAsk: GuardVerdict | undefined;
    const wasAsked = (file: string) => (input.taskState ? input.taskState.dataChangeAsked.includes(file) : asked.has(file));
    if (task && dataLine && !wasAsked(task.file)) {
      const simples = simpleCommands(command);
      const other = simples.find((s) => !isReadOrTest(s));
      if (other) {
        const m = { text: other.text } as Match;
        const file = task.file;
        // Marked only when the user says yes: the runner calls this after ctx.ui.confirm returns true.
        const onConfirmed = () => {
          asked.add(file);
          input.markDataChangeAsked?.(file);
        };
        firstAsk = {
          ...confirm(m, "Data change", `Run "${other.text}" in ${input.cwd}? It is the first command since the task file named a data change. ${dataLine.line}`, "data-change first command"),
          onConfirmed,
        } as GuardVerdict;
      }
    }
    if (confirms.length > 0) return confirms[0];
    if (firstAsk) return firstAsk;

    if (commitAllowed) {
      const def = defaultBranch(input.projectRoot, input.cwd);
      const n = changedLines(input.cwd, def);
      if (n !== undefined && n > COMMIT_NOTICE_LINES) {
        const notice: GuardNotice = { kind: "notice", id: "R44", text: `Notice: ${n} lines changed since ${def}`, detail: `commit-size ${n} lines since ${def}` };
        return notice;
      }
    }
    return { kind: "allow" };
  };

  // GuardDef.id is the GuardId union; the hard-only guard needs its own id so the runner's off switch
  // (`settings.guards[id]`) never matches it. The parent widens the type (see the report).
  return { id: (hardOnly ? "R44-hard" : "R44") as unknown as GuardId, run };
}

/** The shell guard (R44), sections 3 to 7. Hard denies are included. */
export const makeR44 = (deps: R44Deps = {}): GuardDef => makeGuard(false, deps);
export const R44: GuardDef = makeR44();
/** Section 3 alone, always on: register it before R44, since `guards.R44: "off"` skips R44 only. */
export const R44_HARD: GuardDef = makeGuard(true, {});
