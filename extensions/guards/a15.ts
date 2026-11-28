// A15, the interface guard (docs/build/wave1/04-interface-guard.md). No Pi imports.
import { statSync } from "node:fs";
import type { GuardDef, GuardInput } from "./types.ts";

export const DEFAULT_INTERFACE_EXTENSIONS: readonly string[] = [
  ".tsx", ".jsx", ".vue", ".svelte", ".astro", ".html", ".css", ".scss",
];
const TEST_SEGMENTS = new Set(["test", "tests", "__tests__", "e2e"]);

const lower = (s: string) => s.toLowerCase();

/** Path relative to the project root with `/` separators, or undefined when outside it. */
function relativeTo(root: string, path: string): string | undefined {
  const r = root.replace(/\/+$/, "");
  const win = /^[A-Za-z]:/.test(r);
  const a = win ? lower(path) : path;
  const b = win ? lower(r) : r;
  if (a === b) return "";
  return a.startsWith(b + "/") ? path.slice(r.length + 1) : undefined;
}

function globToRegExp(glob: string): RegExp {
  let g = glob.split("\\").join("/").replace(/^\.\//, "");
  let out = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        i++;
        if (g[i + 1] === "/") {
          i++;
          out += "(?:.*/)?";
        } else out += ".*";
      } else out += "[^/]*";
    } else if (c === "?") out += "[^/]";
    else out += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`, "i");
}

/** True when the design system file is missing or empty. Read on every call, no cache. */
function designSystemMissing(root: string): boolean {
  try {
    return statSync(`${root}/design/system.md`).size === 0;
  } catch {
    return true;
  }
}

function run(input: GuardInput) {
  if (input.tool !== "write" && input.tool !== "edit") return { kind: "allow" as const };
  const extensions = (input.settings.interface.extensions ?? DEFAULT_INTERFACE_EXTENSIONS).map(lower);
  const exclude = (input.settings.interface.exclude ?? []).map(globToRegExp);
  for (const path of input.paths) {
    const ext = extensions.find((e) => lower(path).endsWith(e));
    if (!ext) continue;
    const rel = relativeTo(input.projectRoot, path);
    const shown = rel ?? path;
    const segments = shown.split("/");
    if (rel !== undefined && segments[0].toLowerCase() === "design") continue;
    const name = segments[segments.length - 1].toLowerCase();
    if (name.includes(".test.") || name.includes(".spec.")) continue;
    if (segments.slice(0, -1).some((s) => TEST_SEGMENTS.has(s.toLowerCase()))) continue;
    if (rel !== undefined && exclude.some((re) => re.test(rel))) continue;
    if (!designSystemMissing(input.projectRoot)) continue;
    return {
      kind: "deny" as const,
      id: "A15",
      reason: `A15 Blocked: ${shown} is interface code and this project has no design/system.md. Write the design system first with the interface-design skill, or ask the user whether the project has none; if so, they state it in design/system.md as "Design system: none. Decided by the owner on <date>."`,
      detail: `no design/system.md; ${ext}`,
    };
  }
  return { kind: "allow" as const };
}

export const a15: GuardDef = { id: "A15", run };
