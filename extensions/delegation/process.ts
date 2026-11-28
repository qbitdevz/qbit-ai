// The only place that starts a child process (docs/build/delegation/01-runner.md section 3). No Pi imports.
// Started exactly as bin/launch.mjs starts Pi: `pi` on PATH, the Windows `.cmd` shim through one command string.
import { spawn, spawnSync } from "node:child_process";
// @ts-ignore: plain ES module without types
import { buildSpawn } from "../../bin/launch.mjs";

export type ChildSpec = {
  command: string;
  args: string[];
  env: Record<string, string | undefined>;
  cwd: string;
  /** Written to the child's stdin, which is then closed. */
  stdin: string;
};

export type Child = {
  /** Process id of the child, when it has one. */
  pid?: number;
  onStdout(cb: (chunk: string) => void): void;
  onStderr(cb: (chunk: string) => void): void;
  onExit(cb: (code: number | null) => void): void;
  /** Stops the child and everything it started. */
  kill(): void;
};

/** The process layer behind the orphan sweep: injected in tests. */
export type ProcLayer = {
  /** Command line of a live process, or undefined when it is gone or cannot be read. */
  commandLine(pid: number): string | undefined;
  /** Stops the process and everything it started. */
  kill(pid: number): void;
};

export const defaultProc: ProcLayer = {
  commandLine(pid) {
    try {
      const r =
        process.platform === "win32"
          ? spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${Math.trunc(pid)}").CommandLine`], { encoding: "utf8", timeout: 10_000 })
          : spawnSync("ps", ["-p", String(Math.trunc(pid)), "-o", "args="], { encoding: "utf8", timeout: 5000 });
      const out = (r.stdout ?? "").trim();
      return r.status === 0 && out !== "" ? out : undefined;
    } catch {
      return undefined;
    }
  },
  kill(pid) {
    try {
      if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(Math.trunc(pid)), "/T", "/F"], { stdio: "ignore" });
      else process.kill(Math.trunc(pid), "SIGTERM");
    } catch {
      // already gone
    }
  },
};

export type SpawnFn = (spec: ChildSpec) => Child;

/** Frames a text stream on LF only (a CR before it is dropped): Pi's JSONL framing, not Node's `readline` (json.md). */
export function lineSplitter(onLine: (line: string) => void) {
  let buf = "";
  return {
    push(chunk: string) {
      buf += chunk;
      let i: number;
      while ((i = buf.indexOf("\n")) >= 0) {
        let line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line !== "") onLine(line);
      }
    },
    end() {
      const rest = buf.endsWith("\r") ? buf.slice(0, -1) : buf;
      buf = "";
      if (rest !== "") onLine(rest);
    },
  };
}

const EXIT_GRACE_MS = 500;

export const spawnChild: SpawnFn = (spec) => {
  const run = buildSpawn({ command: spec.command, args: spec.args });
  const env = Object.fromEntries(Object.entries(spec.env).filter(([, v]) => v !== undefined)) as NodeJS.ProcessEnv;
  const options = { env, cwd: spec.cwd, stdio: ["pipe", "pipe", "pipe"] as ["pipe", "pipe", "pipe"] };
  const child = run.shell ? spawn(run.command, { ...options, shell: true }) : spawn(run.command, run.args, options);
  let stdoutCb: (s: string) => void = () => {};
  let stderrCb: (s: string) => void = () => {};
  let exitCb: (code: number | null) => void = () => {};
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (d: string) => stdoutCb(d));
  child.stderr.on("data", (d: string) => stderrCb(d));
  let exited = false;
  const finish = (code: number | null) => {
    if (exited) return;
    exited = true;
    exitCb(code);
  };
  child.on("error", (e) => {
    stderrCb(`could not start pi: ${e.message}`);
    finish(127);
  });
  child.on("close", (code) => finish(code));
  // On POSIX a grandchild that keeps the pipes open delays `close` for good: finish on `exit` after a short grace.
  if (process.platform !== "win32") child.on("exit", (code) => setTimeout(() => finish(code), EXIT_GRACE_MS).unref());
  child.stdin.on("error", () => {});
  child.stdin.end(spec.stdin);
  return {
    pid: child.pid,
    onStdout: (cb) => {
      stdoutCb = cb;
    },
    onStderr: (cb) => {
      stderrCb = cb;
    },
    onExit: (cb) => {
      exitCb = cb;
    },
    kill: () => {
      const pid = child.pid;
      if (pid === undefined) return;
      if (process.platform === "win32") {
        // the shim runs Pi under cmd.exe: stop the whole tree
        spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        child.kill("SIGTERM");
        setTimeout(() => {
          if (!exited) child.kill("SIGKILL");
        }, 2000).unref();
      }
    },
  };
};
