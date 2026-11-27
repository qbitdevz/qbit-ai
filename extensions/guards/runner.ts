// The guard runner: settings, order, verdicts, events, failure. No Pi imports; the Pi shapes it
// needs are the small structural types below, so tests drive it with fakes (00-foundation.md).
import { execFileSync } from "node:child_process";
import { capReached, clip, monthFile, writeEvent } from "./events.ts";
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
import { extractPaths, normalisePath, normaliseToolName } from "./tools.ts";
import type { EventOutcome, GuardDef, GuardInput, GuardResult } from "./types.ts";

export type GuardCtx = {
  cwd: string;
  hasUI: boolean;
  ui: { notify(message: string, level?: string): void; confirm(title: string, message: string): Promise<boolean> };
  sessionManager: { getSessionId(): string };
};

export type ToolCallLike = { toolName: string; toolCallId: string; input: Record<string, unknown> };
export type ToolResultLike = { toolCallId: string; content: unknown[] };

export type RunnerOptions = {
  guards?: readonly GuardDef[];
  env?: Env;
  userHome: string;
  platform?: NodeJS.Platform;
  now?: () => Date;
  /** Git top level for `cwd`, or undefined when it is not a git folder. */
  git?: (cwd: string) => string | undefined;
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
  };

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
      };
      const protectedFiles = [homeFile, projectFile].map((f) => normalisePath(f, cwd, opts.userHome, platform));
      const ordered = [makeF0(protectedFiles, platform), ...registry];
      for (const guard of ordered) {
        current = guard.id;
        if (settings.guards[guard.id] === "off") continue;
        if (isChild && CHILD_EXEMPT.has(guard.id)) continue;
        const result: GuardResult = guard.run(guardInput);
        if (result.kind === "allow") continue;
        if (result.kind === "notice") {
          event(ctx, result.id, "notice", tool, result.detail ?? result.text, isChild);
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
  const toolResult = async (ev: ToolResultLike, _ctx: GuardCtx): Promise<{ content: unknown[] } | undefined> => {
    const text = pendingNotices.get(ev.toolCallId);
    if (text === undefined) return undefined;
    pendingNotices.delete(ev.toolCallId);
    return { content: [...ev.content, { type: "text", text }] };
  };

  return { sessionStart, toolCall, toolResult };
}
