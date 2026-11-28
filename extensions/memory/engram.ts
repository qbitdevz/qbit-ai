// The Engram store: the only file that knows Engram (docs/build/memory/01-memory.md section 3). No Pi imports.
// Transport: the CLI, one child process per call (`engram save`, `engram search`). No daemon, no HTTP.
import { execFile } from "node:child_process";
import { MEMORY_TYPES, MemoryUnavailable, type Found, type MemoryStore, type MemoryType, type SaveRequest } from "./types.ts";

export const ENGRAM_TIMEOUT_MS = 4000;

export type RunResult = { code: number | null; stdout: string; stderr: string; failure?: "missing" | "timeout" };
/** Runs a program with an argument vector (no shell). Never rejects. */
export type Run = (bin: string, args: string[], opts: { timeoutMs: number }) => Promise<RunResult>;

export const defaultRun: Run = (bin, args, { timeoutMs }) =>
  new Promise((resolve) => {
    try {
      execFile(
        bin,
        args,
        { timeout: timeoutMs, windowsHide: true, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (!error) return resolve({ code: 0, stdout, stderr });
          const e = error as NodeJS.ErrnoException & { killed?: boolean; signal?: string | null };
          if (e.code === "ENOENT") return resolve({ code: null, stdout, stderr, failure: "missing" });
          if (e.killed || e.signal) return resolve({ code: null, stdout, stderr, failure: "timeout" });
          resolve({ code: typeof e.code === "number" ? e.code : 1, stdout: stdout ?? "", stderr: stderr || e.message });
        },
      );
    } catch (e) {
      resolve({ code: null, stdout: "", stderr: (e as Error).message, failure: (e as NodeJS.ErrnoException).code === "ENOENT" ? "missing" : undefined });
    }
  });

const HEADER = /^\[\d+\] #\d+ \((\w+)\) — (.*)$/;
const FOOTER = /^ {4}(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) \| project: (.*?) \| scope: (.*)$/;

/** Reads `engram search` output. Whatever it cannot read is skipped; no result is not an error. */
export function parseSearch(stdout: string): Found[] {
  const out: Found[] = [];
  const lines = stdout.split(/\r?\n/);
  let open: { type: string; title: string; content: string[] } | undefined;
  for (const line of lines) {
    const header = HEADER.exec(line);
    if (header) {
      open = { type: header[1], title: header[2], content: [] };
      continue;
    }
    if (!open) continue;
    const footer = FOOTER.exec(line);
    if (footer) {
      const content = open.content.join("\n").replace(/\n+$/, "");
      if ((MEMORY_TYPES as readonly string[]).includes(open.type)) {
        const key = /^Key: (.+)$/m.exec(content)?.[1].trim();
        out.push({ type: open.type as MemoryType, key, title: open.title, content, project: footer[2], date: footer[1] });
      }
      open = undefined;
      continue;
    }
    open.content.push(open.content.length === 0 ? line.replace(/^ {4}/, "") : line);
  }
  return out;
}

const firstLine = (s: string) => s.split(/\r?\n/).find((l) => l.trim() !== "")?.trim() ?? "";

export function createEngramStore(opts: { run?: Run; bin?: string; timeoutMs?: number } = {}): MemoryStore {
  const run = opts.run ?? defaultRun;
  const bin = opts.bin ?? "engram";
  const timeoutMs = opts.timeoutMs ?? ENGRAM_TIMEOUT_MS;

  async function call(args: string[]): Promise<string> {
    let r: RunResult;
    try {
      r = await run(bin, args, { timeoutMs });
    } catch (e) {
      throw new MemoryUnavailable(`engram failed: ${(e as Error).message}`);
    }
    if (r.failure === "missing") throw new MemoryUnavailable(`engram not found on PATH (${bin})`);
    if (r.failure === "timeout") throw new MemoryUnavailable("engram timed out");
    if (r.code !== 0) throw new MemoryUnavailable(`engram exited ${r.code}: ${firstLine(r.stderr) || firstLine(r.stdout)}`);
    return r.stdout;
  }

  return {
    async save(r: SaveRequest) {
      await call(["save", r.title, r.content, "--type", r.type, "--project", r.project, "--scope", "personal", "--topic", r.key]);
    },
    async search(q) {
      const args = ["search", q.text, "--all", "--match", "any", "--scope", "personal", "--limit", String(q.limit)];
      if (q.type) args.push("--type", q.type);
      return parseSearch(await call(args));
    },
  };
}
