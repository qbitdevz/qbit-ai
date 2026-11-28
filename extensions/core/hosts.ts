// Host profiles (`rules/hosts/<name>.md`) and the block each host receives. Pure apart from reading a profile.
// Phase 4 builds the Pi renderer and the shapes of the other three as golden text only; nothing writes to another agent's folder.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { splitFrontMatter } from "./records.ts";
import { HOST_NAMES, renderCore } from "./render.ts";
import type { HostName, RenderContext } from "./render.ts";
import type { RecordSet } from "./records.ts";

export interface HostProfile {
  name: HostName;
  target: string;
  marker: "none" | "html-comment";
  /** Bytes of the whole block, markers included. */
  limit: number;
}

export function loadHostProfile(rulesDir: string, name: string): HostProfile {
  if (!(HOST_NAMES as readonly string[]).includes(name)) throw new Error(`unknown host "${name}"`);
  const file = `${name}.md`;
  const { fields } = splitFrontMatter(readFileSync(join(rulesDir, "hosts", file), "utf8"), file);
  const marker = fields.get("marker");
  if (marker !== "none" && marker !== "html-comment") throw new Error(`${file}: marker must be none or html-comment`);
  const limit = Number(fields.get("limit"));
  if (!Number.isInteger(limit) || limit <= 0) throw new Error(`${file}: limit must be a positive whole number`);
  const target = fields.get("target");
  if (!target) throw new Error(`${file}: missing key "target"`);
  return { name: name as HostName, target, marker, limit };
}

export const blockHash = (body: string): string => createHash("sha256").update(body).digest("hex");

/** What one host receives: the rendered core, inside begin and end markers when the host's file is shared. */
export function renderHostBlock(set: RecordSet, profile: HostProfile, ctx: RenderContext): string {
  const body = renderCore(set, { ...ctx, host: profile.name });
  if (profile.marker === "none") return body;
  return `<!-- qbit-ai:begin sha256=${blockHash(body)} -->\n${body}<!-- qbit-ai:end -->\n`;
}
