// The brief a worker receives and the cap on its report (docs/build/delegation/01-runner.md section 5). Pure.
// Never the core, the level rules or the mode paragraph (R45).
import { REPORT_CAP_BYTES } from "./config.ts";
import type { Role } from "./roles.ts";

export function buildBrief(input: { role: Role; task: string; spec?: string; surfaces?: string[] }): string {
  const lines = [`Task: ${input.task}`];
  if (input.spec && input.spec.trim() !== "") lines.push(`Spec: ${input.spec.trim()}`);
  lines.push("Allowed edit surfaces:");
  if (input.role === "worker" && input.surfaces && input.surfaces.length > 0) for (const s of input.surfaces) lines.push(`- ${s}`);
  else lines.push("none, read only");
  lines.push("When you finish, end with the report shape in your instructions.");
  return lines.join("\n") + "\n\n";
}

/** Cuts a report to the cap in bytes (never in the middle of a character) and marks the cut. */
export function clipReport(text: string, cap = REPORT_CAP_BYTES): string {
  const buf = Buffer.from(text, "utf8");
  if (buf.length <= cap) return text;
  let end = cap;
  while (end > 0 && (buf[end] & 0xc0) === 0x80) end--;
  return buf.subarray(0, end).toString("utf8") + `\n[cut at ${cap} bytes]`;
}
