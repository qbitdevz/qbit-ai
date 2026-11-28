// The guard runner: settings, order, verdicts, events, failure. No Pi imports; the Pi shapes it
// needs are the small structural types below, so tests drive it with fakes (00-foundation.md).
import { execFileSync } from "node:child_process";
import { capReached, clip, monthFile, writeEvent } from "./events.ts";
import { a03Notice, taskFileRel } from "./a03.ts";
import { declare as declareTask } from "./a14.ts";
import { makeF0 } from "./f0.ts";
import { GUARDS } from "./registry.ts";
import {
  fileStamp,
  homeSettingsPath,
  loadSettings,
  projectSettingsPath,
  qbitHome,
  type Env,
  type LoadedSettings,
} from "./settings.ts";
import { DATA_CHANGE_ENTRY, newTaskState, onInput, openTask, rebuild, readTaskFile, type TaskState } from "./task-state.ts";
import { extractPaths, normalisePath, normaliseToolName } from "./tools.ts";
import type { EventOutcome, GuardDef, GuardInput, GuardResult } from "./types.ts";

export type GuardCtx = {
  cwd: string;
  hasUI: boolean;
  ui: { notify(message: string, level?: string): void; confirm(title: string, message: string): Promise<boolean> };
  sessionManager: { getSessionId(): string; getBranch?(): readonly unknown[] };
};

export type ToolCallLike = { toolName: string; toolCallId: string; input: Record<string, unknown> };
export type ToolResultLike = {
  toolCallId: string;
  content: unknown[];
  toolName?: string;
  input?: Record<string, unknown>;
  isError?: boolean;
};

export type RunnerOptions = {
  guards?: readonly GuardDef[];
  env?: Env;
  userHome: string;
  platform?: NodeJS.Platform;
  now?: () => Date;
  /** Git top level for `cwd`, or undefined when it is not a git folder. */
  git?: (cwd: string) => string | undefined;
  /** `pi.appendEntry`, for the data-change entries (piece 1 section 6). */
  appendEntry?: (customType: string, data: unknown) => void;
};

export const noUiReason = (question: string) =>
  `Needs the user's confirmation: ${question} No interface is available here, so it was not run. Ask the user; if they agree, it runs from a session that can ask them.`;

function gitTopLevel(cwd: string): string | undefined {
  try {
    const out = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd,
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
      encoding: "utf8",
    }).trim();
    return out === "" ? undefined : out;
  } catch {
    return undefined;
  }
}

/** A14 and A04 do not apply in a child process (section 6). */
const CHILD_EXEMPT = new Set(["A14", "A04"]);

/**
 * The D32 review's proposal files are harness output, not project work: A14 does not apply to a
 * `write` or `edit` (never a `subagent_run` writer) whose every path is `<home>/proposals/<name>.md` (docs/build/review/01-review.md
 * section 6). Nothing else is exempted.
 */
function proposalOnly(paths: readonly string[], proposalsDir: string): boolean {
  const win = /^[A-Za-z]:/.test(proposalsDir);
  const low = (s: string) => (win ? s.toLowerCase() : s);
  const dir = low(proposalsDir.replace(/\/+$/, "")) + "/";
  return (
    paths.length > 0 &&
    paths.every((p) => {
      const a = low(p);
      if (!a.startsWith(dir)) return false;
      const name = a.slice(dir.length);
      // a plain file name: no folder, no NTFS stream (`:`) or other reserved character
      return /^[^/\\:*?"<>|]+\.md$/.test(name);
    })
  );
}

export function createGuards(opts: RunnerOptions) {
  const platform = opts.platform ?? process.platform;
  const now = opts.now ?? (() => new Date());
  const git = opts.git ?? gitTopLevel;
  const registry = opts.guards ?? GUARDS;
  const envOf = () => opts.env ?? process.env;

  // Per-session state, reset at session_start.
  let home = "";
  let cwd = "";
  let projectRoot = "";
  let vcs: "git" | "none" = "none";
  let homeFile = "";
  let projectFile = "";
  let stamps = "";
  let loaded: LoadedSettings | undefined;
  let eventFailurePrinted = false;
  let guardFailurePrinted = false;
  const pendingNotices = new Map<string, string>();
  let taskState: TaskState = newTaskState();

  const print = (ctx: GuardCtx, message: string) => {
    try {
      if (ctx.hasUI) ctx.ui.notify(message, "warning");
      else console.error(message);
    } catch {
      // printing never changes a verdict
    }
  };

  const init = (ctx: GuardCtx) => {
    home = qbitHome(envOf(), opts.userHome);
    cwd = normalisePath(ctx.cwd, ctx.cwd, opts.userHome, platform);
    const top = git(ctx.cwd);
    vcs = top ? "git" : "none";
    projectRoot = top ? normalisePath(top, ctx.cwd, opts.userHome, platform) : cwd;
    homeFile = homeSettingsPath(home);
    projectFile = projectSettingsPath(projectRoot);
    stamps = "";
    loaded = undefined;
    eventFailurePrinted = false;
    guardFailurePrinted = false;
    rebuildState(ctx);
  };

  /** Task state from the current branch (resume, tree change). A prompt counter restarts at 0. */
  function rebuildState(ctx: GuardCtx) {
    let entries: readonly unknown[] = [];
    try {
      entries = ctx.sessionManager.getBranch?.() ?? [];
    } catch {
      entries = [];
    }
    taskState = rebuild(entries);
  }

  /** Reads the files when either modification time changed since the last read. */
  const settingsNow = (): LoadedSettings => {
    const stamp = `${fileStamp(homeFile)}|${fileStamp(projectFile)}`;
    if (!loaded || stamp !== stamps) {
      loaded = loadSettings(homeFile, projectFile);
      stamps = stamp;
    }
    return loaded;
  };

  const event = (ctx: GuardCtx, guard: string, outcome: EventOutcome, tool: string, detail: string, child: boolean) => {
    const failure = writeEvent(home, {
      v: 1,
      ts: now().toISOString(),
      guard,
      outcome,
      tool,
      project: projectRoot,
      session: ctx.sessionManager.getSessionId(),
      child,
      detail: clip(detail),
      ...(envOf().QBIT_TRIAL === "1" ? { trial: true as const } : {}),
    });
    if (failure && !eventFailurePrinted) {
      eventFailurePrinted = true;
      print(ctx, `qbit events: not written (${failure})`);
    }
  };

  const sessionStart = async (_event: unknown, ctx: GuardCtx): Promise<void> => {
    try {
      init(ctx);
      const lines = [...settingsNow().notes];
      if (capReached(monthFile(home, now().toISOString()))) {
        lines.push("the event log is at its 5 MB cap and is not appended.");
      }
      if (lines.length > 0) print(ctx, `qbit guards: ${lines.join(" ")}`);
    } catch (e) {
      print(ctx, `guards: session start failed (${(e as Error).message})`);
    }
  };

  const toolCall = async (ev: ToolCallLike, ctx: GuardCtx): Promise<{ block: true; reason: string } | undefined> => {
    let current = "foundation";
    const tool = normaliseToolName(String(ev.toolName));
    const isChild = envOf().QBIT_AI_CHILD === "1";
    try {
      if (!loaded) init(ctx);
      const { settings } = settingsNow();
      const input = (ev.input ?? {}) as Record<string, unknown>;
      const guardInput: GuardInput = {
        tool,
        input,
        paths: extractPaths(input, cwd, opts.userHome, platform),
        command: tool === "bash" && typeof input.command === "string" ? input.command : undefined,
        cwd,
        projectRoot,
        vcs,
        isChild,
        settings,
        task: openTask(taskState, projectRoot),
        taskState,
        markDataChangeAsked,
      };
      const protectedFiles = [homeFile, projectFile].map((f) => normalisePath(f, cwd, opts.userHome, platform));
      const ordered = [makeF0(protectedFiles, platform), ...registry];
      for (const guard of ordered) {
        current = guard.id;
        if (settings.guards[guard.id] === "off") continue;
        if (isChild && CHILD_EXEMPT.has(guard.id)) continue;
        if (guard.id === "A14" && (tool === "write" || tool === "edit") && proposalOnly(guardInput.paths, normalisePath(`${home}/proposals`, cwd, opts.userHome, platform))) continue;
        const result: GuardResult = guard.run(guardInput);
        if (result.kind === "allow") continue;
        if (result.kind === "notice") {
          event(ctx, result.id, result.outcome ?? "notice", tool, result.detail ?? result.text, isChild);
          const prior = pendingNotices.get(ev.toolCallId);
          pendingNotices.set(ev.toolCallId, prior ? `${prior}\n${result.text}` : result.text);
          continue;
        }
        if (result.kind === "deny") {
          event(ctx, result.id, "denied", tool, result.detail ?? result.reason, isChild);
          return { block: true, reason: result.reason };
        }
        const detail = result.detail ?? result.reason;
        if (!ctx.hasUI) {
          event(ctx, result.id, "blocked-no-ui", tool, detail, isChild);
          return { block: true, reason: noUiReason(result.question) };
        }
        const yes = await ctx.ui.confirm(result.title, result.question);
        if (yes) {
          event(ctx, result.id, "confirmed", tool, detail, isChild);
          result.onConfirmed?.();
          return undefined;
        }
        event(ctx, result.id, "declined", tool, detail, isChild);
        return { block: true, reason: `The user declined: ${result.question}` };
      }
      return undefined;
    } catch (e) {
      const message = (e as Error)?.message ?? String(e);
      try {
        event(ctx, current, "error", tool, message, isChild);
      } catch {
        // the block below still happens
      }
      if (!guardFailurePrinted) {
        guardFailurePrinted = true;
        print(ctx, `guards: ${current} failed (${message})`);
      }
      return { block: true, reason: `qbit guard ${current} failed: ${message}. The call was not run.` };
    }
  };

  /** Appends a guard notice to the result of the call that produced it. */
  const toolResult = async (ev: ToolResultLike, ctx: GuardCtx): Promise<{ content: unknown[] } | undefined> => {
    const texts: string[] = [];
    const pending = pendingNotices.get(ev.toolCallId);
    if (pending !== undefined) {
      pendingNotices.delete(ev.toolCallId);
      texts.push(pending);
    }
    const a03 = taskFileNotice(ev, ctx);
    if (a03) texts.push(a03);
    if (texts.length === 0) return undefined;
    return { content: [...ev.content, { type: "text", text: texts.join("\n") }] };
  };

  /** A03 (piece 1 section 7): after a successful write or edit of odd/tasks/*.md. Never blocks. */
  const taskFileNotice = (ev: ToolResultLike, ctx: GuardCtx): string | undefined => {
    try {
      if (!loaded || ev.isError) return undefined;
      const tool = normaliseToolName(String(ev.toolName ?? ""));
      if (tool !== "write" && tool !== "edit") return undefined;
      const { settings } = settingsNow();
      if (settings.guards.A03 === "off") return undefined;
      for (const path of extractPaths(ev.input ?? {}, cwd, opts.userHome, platform)) {
        const rel = taskFileRel(projectRoot, path);
        if (!rel) continue;
        const content = readTaskFile(projectRoot, rel);
        const notice = content === undefined ? undefined : a03Notice(rel, content);
        if (!notice) continue;
        event(ctx, "A03", "notice", tool, notice.detail, envOf().QBIT_AI_CHILD === "1");
        return notice.text;
      }
    } catch {
      // a notice never changes a result
    }
    return undefined;
  };

  /** An `input` event: a source other than `extension` is a new user message. */
  const input = (ev: { source?: unknown }) => onInput(taskState, ev?.source);

  const notDeclared = (text: string) => ({
    content: [{ type: "text" as const, text }],
    details: { refused: true as const },
    isError: true as const,
  });

  /** What the `qbit_declare` tool does (piece 1 section 2). */
  const declare = async (params: Record<string, unknown>, ctx: GuardCtx) => {
    if (!loaded) init(ctx);
    const isChild = envOf().QBIT_AI_CHILD === "1";
    const result = declareTask(params, taskState, projectRoot, { defer: true });
    const { event: ev, commit, ...toolResult } = result;
    // D37: a declaration with assumptions waits for the user's confirmation.
    const assumed = typeof params.assumed === "string" ? params.assumed.trim() : "";
    if (commit && assumed !== "" && assumed.toLowerCase() !== "nothing") {
      if (!ctx.hasUI) {
        event(ctx, "A14", "blocked-no-ui", "qbit_declare", "assumptions need confirmation", isChild);
        return notDeclared(
          `Not declared: it assumes "${assumed}", which needs the user's confirmation, and no interface is available here. Ask the user what they meant, then declare again.`,
        );
      }
      const ok = await ctx.ui.confirm("Assumptions", `${toolResult.content[0].text}\n\nGo on with these assumptions?`);
      if (!ok) {
        event(ctx, "A14", "declined", "qbit_declare", "assumptions not confirmed", isChild);
        return notDeclared(
          "Not declared: the user did not confirm the assumptions. Ask the user what they meant, then declare again with their answer.",
        );
      }
      commit();
      event(ctx, "A14", ev.outcome, "qbit_declare", `${ev.detail} confirmed`, isChild);
      return toolResult;
    }
    commit?.();
    event(ctx, "A14", ev.outcome, "qbit_declare", ev.detail, isChild);
    return toolResult;
  };

  /** Piece 2: remember that the first post-Data-change command of a task file asked. */
  const markDataChangeAsked = (file: string) => {
    if (taskState.dataChangeAsked.includes(file)) return;
    taskState.dataChangeAsked.push(file);
    opts.appendEntry?.(DATA_CHANGE_ENTRY, { file });
  };

  return { sessionStart, toolCall, toolResult, input, declare, rebuildState, markDataChangeAsked, state: () => taskState };
}
