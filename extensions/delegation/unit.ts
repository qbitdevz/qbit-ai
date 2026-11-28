// The identity of a unit of delegated work (A08): agent plus Spec line, or agent plus a hash of the task. Pure.
import { createHash } from "node:crypto";

export function unitKey(agent: string, spec: string | undefined, task: string | undefined): string {
  const s = (spec ?? "").replace(/\s+/g, " ").trim();
  if (s !== "") return `${agent}|${s}`;
  return `${agent}|${createHash("sha1").update(task ?? "").digest("hex")}`;
}
