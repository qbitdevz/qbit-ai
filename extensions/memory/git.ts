// The git top level of a folder, async. No Pi imports.
import { execFile } from "node:child_process";

/** The git top level of a folder, or undefined. Async: a slow git never blocks the event loop. */
export function gitTopLevel(cwd: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    try {
      execFile("git", ["rev-parse", "--show-toplevel"], { cwd, timeout: 5000, encoding: "utf8", windowsHide: true }, (error, stdout) => {
        const out = error ? "" : String(stdout).trim();
        resolve(out === "" ? undefined : out);
      });
    } catch {
      resolve(undefined);
    }
  });
}
