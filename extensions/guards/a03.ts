// A03: notice after writing a task file (docs/build/wave1/01-declaration-guard.md section 7). Pure; never blocks.
// Runs in the runner's tool_result step, because it reads the file after the write.
import { parseHeader } from "./task-state.ts";

/** Filled: the value after the colon is not empty and holds no `<` (a template placeholder). */
function filled(head: string, label: string): boolean {
  const re = new RegExp(`${label}:[ \t]*([^\r\n]*)`, "g");
  for (const m of head.matchAll(re)) {
    const value = m[1].trim();
    if (value !== "" && !value.includes("<")) return true;
  }
  return false;
}

/** `odd/tasks/*.md` under the project root: the relative path, else undefined. */
export function taskFileRel(projectRoot: string, path: string): string | undefined {
  const win = /^[A-Za-z]:/.test(projectRoot);
  const root = projectRoot.replace(/\/+$/, "");
  const a = win ? path.toLowerCase() : path;
  const b = win ? root.toLowerCase() : root;
  if (!a.startsWith(b + "/odd/tasks/")) return undefined;
  const rel = path.slice(root.length + 1);
  return rel.toLowerCase().endsWith(".md") && !rel.slice("odd/tasks/".length).includes("/") ? rel : undefined;
}

export type A03Notice = { text: string; detail: string };

export function a03Notice(file: string, content: string): A03Notice | undefined {
  const head = content.split(/\r?\n## /)[0];
  const noReq = !filled(head, "Requirement") && !filled(head, "Exempt");
  const noRules = !parseHeader(content).hasRulesLine;
  if (!noReq && !noRules) return undefined;
  const parts: string[] = [];
  const missing: string[] = [];
  if (noReq) {
    parts.push("names no Requirement or Exempt line");
    missing.push("Requirement or Exempt");
  }
  if (noRules) {
    parts.push('has no "Rules at stake:" line');
    missing.push("Rules at stake");
  }
  return { text: `Notice: ${file} ${parts.join(" and ")}.`, detail: `${file}: no ${missing.join(" and no ")}` };
}
