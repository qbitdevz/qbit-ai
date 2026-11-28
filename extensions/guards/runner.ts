// The guard runner: settings, order, verdicts, events, failure. No Pi imports; the Pi shapes it
// needs are the small structural types below, so tests drive it with fakes (00-foundation.md).
import { execFileSync } from "node:child_process";
import { capReached, clip, monthFile, writeEvent } from "./events.ts";
import { a03Notice, taskFileRel } from "./a03.ts";
import { bcddDetail, resolveBcdd, type Bcdd } from "../core/modules.ts";
import { declare as declareTask } from "./a14.ts";
import { isDocumentation, rowsDetail, type CloseBridge, type CloseFacts, type CloseRecord } from "./a16.ts";
import { floorMatches, packageRiskItems } from "../core/l01.ts";
import { createTracker, type Tracker } from "./delegation.ts";
import { resolveMode } from "../qbit-core-lib.ts";
import { makeF0 } from "./f0.ts";
import { mark } from "./a09.ts";
import { r35Text, readReviewSwitch, reviewState } from "./r35.ts";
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
import { DATA_CHANGE_ENTRY, LEVEL_RANK, newTaskState, onInput, openTask, parseHeader, rebuild, readTaskFile, type TaskState } from "./task-state.ts";
import { extractPaths, normalisePath, normaliseToolName } from "./tools.ts";
import type { DelegationSource, DelegationView, EventOutcome, GuardDef, GuardInput, GuardResult } from "./types.ts";

export type GuardCtx = {
  cwd: string;
  hasUI: boolean;
  ui: { notify(message: string, level?: string): void; confirm(title: string, message: string): Promise<boolean> };
  sessionManager: { getSessionId(): string; getBranch?(): readonly unknown[] };
  /** R12: `ctx.getContextUsage()`; missing or null means no reading. */
  getContextUsage?(): { tokens?: number | null; contextWindow?: number | null } | undefined | null;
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
  /** The runner of workers, for the delegation guards (R09, A08); missing means no run is known. */
  delegation?: () => DelegationSource | undefined;
  /** A09: every text the runner appends to a result starts with the harness prefix. Off by default; qbit-guards.ts turns it on. */
  markNotices?: boolean;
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

/** The path relative to the project root with `/` separators, or undefined when it is not inside the project. Windows compares without case. */
export function relativeInside(projectRoot: string, path: string, platform: NodeJS.Platform = process.platform): string | undefined {
  const root = projectRoot.replace(/\\/g, "/").replace(/\/+$/, "");
  const lower = (x: string) => (platform === "win32" ? x.toLowerCase() : x);
  const p = path.replace(/\\/g, "/");
  if (!lower(p).startsWith(lower(root) + "/")) return undefined;
  const rel = p.slice(root.length + 1);
  return rel === "" || rel.split("/").includes("..") ? undefined : rel;
}

/** A14 and A04 do not apply in a child process (section 6). */
const CHILD_EXEMPT = new Set(["A14", "A04", "R08", "R12", "R15", "A08"]);

/**
 * A worker's own edit surfaces. Fails closed: a worker (role `worker`) with no variable, an empty one or an unreadable
 * one gets an empty list, which allows no write. Only a missing variable outside a worker means no check.
 */
function childSurfaces(raw: string | undefined, role: string | undefined): string[] | undefined {
  if (raw === undefined || raw === "") return role === "worker" ? [] : undefined;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** `subagent_run` calls of the assistant message at the end of the branch (this call included), writers only. */
function siblingLaunches(ctx: GuardCtx, writers: readonly string[]): { agent: string; surfaces: string[] }[] {
  try {
    const branch = ctx.sessionManager.getBranch?.() ?? [];
    const last = branch[branch.length - 1] as any;
    const m = last?.message ?? last;
    if (!m || m.role !== "assistant" || !Array.isArray(m.content)) return [];
    return m.content
      .filter((c: any) => c?.type === "toolCall" && normaliseToolName(String(c.name)) === "subagent_run")
      .map((c: any) => ({
        agent: String(c.arguments?.agent ?? ""),
        surfaces: Array.isArray(c.arguments?.surfaces) ? c.arguments.surfaces.filter((s: unknown) => typeof s === "string") : [],
      }))
      .filter((s: { agent: string }) => s.agent === "worker" || writers.includes(s.agent));
  } catch {
    return [];
  }
}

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
  // The optional BCDD module, resolved once at session start and fixed for the session (docs/build/phase4/03-method-module.md section 2).
  let bcdd: Bcdd = { on: false, source: "none" };
  let rulesNoted = false;
  let eventFailurePrinted = false;
  let guardFailurePrinted = false;
  const pendingNotices = new Map<string, string>();
  const m = (text: string) => (opts.markNotices ? mark(text) : text);
  // R35 (wave 3): a file was written since the last user message; the keys already noticed this session.
  let wroteThisRequest = false;
  const r35Noticed = new Set<string>();
  // A16 (docs/build/phase4/04-size-risk-close.md): floor notices once per item per session; what this request wrote, for the close.
  const floorNoticed = new Set<number>();
  let floorThisRequest: { n: number; path: string }[] = [];
  let wroteCodeThisRequest = false;
  let refusedInARow = 0;
  let taskState: TaskState = newTaskState();
  let tracker: Tracker = createTracker();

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
    tracker = createTracker();
    wroteThisRequest = false;
    r35Noticed.clear();
    floorNoticed.clear();
    floorThisRequest = [];
    wroteCodeThisRequest = false;
    refusedInARow = 0;
    const { settings: start } = settingsNow();
    bcdd = resolveBcdd({ homeSetting: start.modules?.bcdd, contractPath: start.contract?.path, projectRoot });
    rulesNoted = false;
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
      if (envOf().QBIT_AI_CHILD !== "1") event(ctx, "MOD", "notice", "session_start", bcddDetail(bcdd), false);
      const lines = [...settingsNow().notes];
      if (capReached(monthFile(home, now().toISOString()))) {
        lines.push("the event log is at its 5 MB cap and is not appended.");
      }
      if (lines.length > 0) print(ctx, `qbit guards: ${lines.join(" ")}`);
    } catch (e) {
      print(ctx, `guards: session start failed (${(e as Error).message})`);
    }
  };

  const delegationView = (ctx: GuardCtx, tool: string, writers: readonly string[]): DelegationView => {
    const src = opts.delegation?.();
    return {
      running: src ? src.running() : [],
      continuable: (unit) => src?.continuable(unit, cwd),
      siblings: tool === "subagent_run" ? siblingLaunches(ctx, writers) : [],
      backstop: tracker.backstop(),
    };
  };

  const toolCall = async (ev: ToolCallLike, ctx: GuardCtx): Promise<{ block: true; reason: string } | undefined> => {
    let current = "foundation";
    const tool = normaliseToolName(String(ev.toolName));
    const isChild = envOf().QBIT_AI_CHILD === "1";
    try {
      if (!loaded) init(ctx);
      const { settings } = settingsNow();
      let input = (ev.input ?? {}) as Record<string, unknown>;
      // The design and the core table say `writer`; the agent is `worker` (docs/build/delegation/01-runner.md section 2).
      if (tool === "subagent_run" && input.agent === "writer") input = { ...input, agent: "worker" };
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
        mode: resolveMode(envOf()).mode,
        delegation: delegationView(ctx, tool, settings.writerAgents),
        surfaces: isChild ? childSurfaces(envOf().QBIT_AI_SURFACES, envOf().QBIT_AI_ROLE) : undefined,
        task: openTask(taskState, projectRoot),
        taskState,
        markDataChangeAsked,
      };
      const protectedFiles = [homeFile, projectFile].map((f) => normalisePath(f, cwd, opts.userHome, platform));
      const ordered = [makeF0(protectedFiles, platform), ...registry];
      for (const guard of ordered) {
        current = guard.id;
        if (guard.module === "bcdd" && !bcdd.on) continue;
        // a worker's edit surfaces are a limit the runner set, not a rule of the user's: R09 off does not lift them
        if (settings.guards[guard.id] === "off" && !(isChild && guard.id === "R09")) continue;
        if (isChild && CHILD_EXEMPT.has(guard.id)) continue;
        if (guard.id === "A14" && (tool === "write" || tool === "edit") && proposalOnly(guardInput.paths, normalisePath(`${home}/proposals`, cwd, opts.userHome, platform))) continue;
        const result: GuardResult = guard.run(guardInput);
        if (result.kind === "allow") continue;
        if (result.kind === "notice") {
          event(ctx, result.id, result.outcome ?? "notice", tool, result.detail ?? result.text, isChild);
          const prior = pendingNotices.get(ev.toolCallId);
          pendingNotices.set(ev.toolCallId, prior ? `${prior}\n${m(result.text)}` : m(result.text));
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
        return { block: true, reason: `${result.id} The user declined: ${result.question}` };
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
      return { block: true, reason: `${current} qbit guard failed: ${message}. The call was not run.` };
    }
  };

  /** Appends a guard notice to the result of the call that produced it. */
  const toolResult = async (ev: ToolResultLike, ctx: GuardCtx): Promise<{ content: unknown[] } | undefined> => {
    const texts: string[] = [];
    const written = normaliseToolName(String(ev.toolName ?? ""));
    if ((written === "write" || written === "edit") && !ev.isError) {
      wroteThisRequest = true;
      noteWrite(ev);
    }
    const pending = pendingNotices.get(ev.toolCallId);
    if (pending !== undefined) {
      pendingNotices.delete(ev.toolCallId);
      texts.push(pending);
    }
    const a03 = taskFileNotice(ev, ctx);
    if (a03) texts.push(m(a03));
    texts.push(...delegationNotices(ev, ctx));
    texts.push(...floorNotices(ev, ctx));
    if (texts.length === 0) return undefined;
    return { content: [...ev.content, { type: "text", text: texts.join("\n") }] };
  };

  /** L01 items the declaration that counts names: the declaration's own and those of its task file's header. */
  const declaredRisk = (): number[] => {
    const cur = taskState.current;
    const items = new Set(cur?.risk ?? []);
    const text = cur?.taskFile ? readTaskFile(projectRoot, cur.taskFile) : undefined;
    if (text !== undefined) for (const n of parseHeader(text).risk) items.add(n);
    return [...items].sort((a, b) => a - b);
  };

  /** What a successful write or edit adds to this request: a code file (not documentation) was written. */
  const noteWrite = (ev: ToolResultLike) => {
    try {
      if (!loaded) return;
      const extra = settingsNow().settings.close.docExtensions ?? [];
      const paths = extractPaths(ev.input ?? {}, cwd, opts.userHome, platform);
      if (paths.some((p) => !isDocumentation(p, extra))) wroteCodeThisRequest = true;
    } catch {
      // a note never changes a result
    }
  };

  /** A16 floor signals: after a write or edit of a path that matches an L01 item's floor, once per item per session. Never blocks. */
  const floorNotices = (ev: ToolResultLike, ctx: GuardCtx): string[] => {
    try {
      if (!loaded || ev.isError || envOf().QBIT_AI_CHILD === "1") return [];
      const tool = normaliseToolName(String(ev.toolName ?? ""));
      if (tool !== "write" && tool !== "edit") return [];
      if (settingsNow().settings.guards.A16 === "off") return [];
      const named = declaredRisk();
      const out: string[] = [];
      for (const path of extractPaths(ev.input ?? {}, cwd, opts.userHome, platform)) {
        const rel = relativeInside(projectRoot, path, platform);
        if (rel === undefined) continue;
        for (const n of floorMatches(packageRiskItems(), rel)) {
          if (named.includes(n) || floorNoticed.has(n)) continue;
          floorNoticed.add(n);
          floorThisRequest.push({ n, path: rel });
          event(ctx, "A16", "notice", tool, `floor item ${n} ${rel}`, false);
          out.push(m(`${rel} looks like L01 item ${n}. Declare it or say in the close why not.`));
        }
      }
      return out;
    } catch {
      return [];
    }
  };

  /** R08 and R12 (docs/build/delegation/02-wave2-guards.md sections 6 and 7). Never blocks. */
  const delegationNotices = (ev: ToolResultLike, ctx: GuardCtx): string[] => {
    try {
      if (!loaded || envOf().QBIT_AI_CHILD === "1") return [];
      const { settings } = settingsNow();
      const tool = normaliseToolName(String(ev.toolName ?? ""));
      const input = (ev.input ?? {}) as Record<string, unknown>;
      const text = (ev.content ?? [])
        .map((c) => (c && typeof c === "object" && typeof (c as any).text === "string" ? (c as any).text : ""))
        .join("");
      let usage: ReturnType<NonNullable<GuardCtx["getContextUsage"]>>;
      try {
        usage = ctx.getContextUsage?.();
      } catch {
        usage = undefined;
      }
      const found = tracker.check({
        tool,
        input,
        paths: extractPaths(input, cwd, opts.userHome, platform),
        text,
        isError: ev.isError === true,
        projectRoot,
        mode: resolveMode(envOf()).mode,
        declaredThisRequest: taskState.declaredAtPrompt === taskState.prompt,
        r08: settings.guards.R08 !== "off",
        r12: settings.guards.R12 !== "off",
        usage,
      });
      for (const c of found) event(ctx, c.id, "notice", tool, c.detail, false);
      return found.map((c) => m(c.text));
    } catch {
      return [];
    }
  };

  /** A03 (piece 1 section 7): after a successful write or edit of odd/tasks/*.md. Never blocks. */
  const taskFileNotice = (ev: ToolResultLike, ctx: GuardCtx): string | undefined => {
    try {
      if (!loaded || ev.isError || !bcdd.on) return undefined;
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
  const input = (ev: { source?: unknown }) => {
    onInput(taskState, ev?.source);
    if (ev?.source !== "extension") {
      tracker.newRequest();
      wroteThisRequest = false;
      floorThisRequest = [];
      wroteCodeThisRequest = false;
      refusedInARow = 0;
    }
  };

  /**
   * R35 (docs/build/wave3/01-wave3.md section 3): `agent_before_settle`. One notice, in the same continuation as any entry
   * proposed before it, when a Sensitive task whose run wrote files has no valid review result in its Log. Never throws.
   */
  const settle = async (ev: { entries?: unknown[] }, ctx: GuardCtx): Promise<{ entries: unknown[]; continue: true } | undefined> => {
    try {
      if (envOf().QBIT_AI_CHILD === "1" || !loaded || !wroteThisRequest) return undefined;
      const { settings } = settingsNow();
      if (settings.guards.R35 === "off" || readReviewSwitch(homeFile) === "off") return undefined;
      const cur = taskState.current;
      if (!cur) return undefined;
      const text = cur.taskFile ? readTaskFile(projectRoot, cur.taskFile) : undefined;
      const header = text === undefined ? undefined : parseHeader(text).level;
      const level = header && LEVEL_RANK[header] > LEVEL_RANK[cur.level] ? header : cur.level;
      if (level !== "Sensitive") return undefined;
      const state = text === undefined ? { reviewed: false, changes: 0 } : reviewState(text);
      if (state.reviewed) return undefined;
      const file = cur.taskFile ?? "(no task file)";
      const key = `${file}|${state.changes}`;
      if (r35Noticed.has(key)) return undefined;
      r35Noticed.add(key);
      event(ctx, "R35", "notice", "agent_before_settle", `${file} unreviewed`, false);
      return {
        entries: [...(ev?.entries ?? []), { type: "custom_message", customType: "qbit-guards", content: r35Text(file), display: false }],
        continue: true,
      };
    } catch {
      return undefined; // a notice never breaks a run
    }
  };

  const notDeclared = (text: string) => ({
    content: [{ type: "text" as const, text }],
    details: { refused: true as const },
    isError: true as const,
  });

  /** What the `qbit_declare` tool does (piece 1 section 2). */
  const declare = async (params: Record<string, unknown>, ctx: GuardCtx) => {
    if (!loaded) init(ctx);
    const isChild = envOf().QBIT_AI_CHILD === "1";
    // Without the BCDD module there is no contract to hold rules at stake: the list is kept in the schema (a stable declaration)
    // and ignored here, with one line saying so the first time (docs/build/phase4/03-method-module.md 3.2).
    const ignored = !bcdd.on && Array.isArray(params.rulesAtStake) && params.rulesAtStake.length > 0;
    const result = declareTask(ignored ? { ...params, rulesAtStake: [] } : params, taskState, projectRoot, { defer: true });
    const { event: ev, commit, ...toolResult } = result;
    if (ignored && !result.isError && !rulesNoted) {
      rulesNoted = true;
      toolResult.content = [{ ...toolResult.content[0], text: `${toolResult.content[0].text}
No contract in this project: rules at stake ignored.` }];
    }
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

  /** The close tool's side (memory/register.ts reads it through the slot of guards/a16.ts): the facts a close is checked against, and its record. */
  const closeBridge: CloseBridge = {
    facts(ctx): CloseFacts {
      if (!loaded) init(ctx as GuardCtx);
      const { settings } = settingsNow();
      const cur = taskState.current;
      let level = cur?.level;
      const text = cur?.taskFile ? readTaskFile(projectRoot, cur.taskFile) : undefined;
      const header = text === undefined ? undefined : parseHeader(text).level;
      if (header && (level === undefined || LEVEL_RANK[header] > LEVEL_RANK[level])) level = header;
      return {
        guardOn: settings.guards.A16 !== "off" && envOf().QBIT_AI_CHILD !== "1",
        level,
        declared: declaredRisk(),
        rules: bcdd.on ? cur?.rulesAtStake ?? [] : undefined,
        wrote: wroteThisRequest,
        wroteCode: wroteCodeThisRequest,
        floor: [...floorThisRequest],
        refusedInARow,
      };
    },
    record(ctx, r: CloseRecord) {
      const g = ctx as GuardCtx;
      if (r.factsError !== undefined) event(g, "A16", "error", "qbit_close", `facts not read: ${r.factsError}`, false);
      if (!r.accepted) {
        refusedInARow++;
        event(g, "A16", "denied", "qbit_close", rowsDetail(r.rows), false);
        return;
      }
      refusedInARow = 0;
      const base = `${r.level ?? "none"} risk=${r.items && r.items.length > 0 ? r.items.join(",") : "none"} checks=${r.checks} memory=${r.memory}`;
      event(g, "A16", "closed", "qbit_close", r.partial ? `${base} partial; ${rowsDetail(r.rows)}` : base, false);
    },
  };

  return { sessionStart, toolCall, toolResult, input, settle, declare, rebuildState, markDataChangeAsked, closeBridge, state: () => taskState };
}
