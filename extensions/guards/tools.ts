// Tool-name normalisation and path extraction (00-foundation.md section 5). Pure.
import { posix, win32 } from "node:path";

export type Platform = NodeJS.Platform;

const BRIDGE_PREFIX = "mcp__custom-tools__";

/** Removes a leading `mcp__custom-tools__` and lower-cases. */
export function normaliseToolName(name: string): string {
  const bare = name.startsWith(BRIDGE_PREFIX) ? name.slice(BRIDGE_PREFIX.length) : name;
  return bare.toLowerCase();
}

/** `~` expands to `home`; relative paths resolve against `cwd`; separators become `/`; a Windows drive letter is upper-cased. */
export function normalisePath(raw: string, cwd: string, home: string, platform: Platform = process.platform): string {
  const p = platform === "win32" ? win32 : posix;
  let value = raw;
  if (value === "~") value = home;
  else if (value.startsWith("~/") || value.startsWith("~\\")) value = p.join(home, value.slice(2));
  const absolute = p.resolve(cwd, value).replace(/\\/g, "/");
  return platform === "win32" ? absolute.replace(/^([a-z]):/, (_m, d: string) => `${d.toUpperCase()}:`) : absolute;
}

/** Windows compares case-insensitively; elsewhere the comparison is exact. Both sides are normalised first. */
export function samePath(a: string, b: string, platform: Platform = process.platform): boolean {
  return platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/** Paths from `path`, `file_path` and `paths` (array) of a tool input, absolute and normalised. */
export function extractPaths(
  input: Record<string, unknown>,
  cwd: string,
  home: string,
  platform: Platform = process.platform,
): string[] {
  const raw: string[] = [];
  for (const key of ["path", "file_path"]) {
    const v = input[key];
    if (typeof v === "string" && v !== "") raw.push(v);
  }
  if (Array.isArray(input.paths)) {
    for (const v of input.paths) if (typeof v === "string" && v !== "") raw.push(v);
  }
  return raw.map((r) => normalisePath(r, cwd, home, platform));
}
