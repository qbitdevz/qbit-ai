// The core a default Pi session receives (every tool present, organic, no module), rendered from the repository's records.
// For tests and the meter: they ask for the text instead of reading a file.
import { fileURLToPath } from "node:url";
import { loadRecordSet } from "./records.ts";
import { contextFor, renderCore } from "./render.ts";

export const PACKAGE_RULES_DIR = fileURLToPath(new URL("../../rules", import.meta.url));

export function defaultCore(rulesDir: string = PACKAGE_RULES_DIR): string {
  return renderCore(loadRecordSet(rulesDir), contextFor({ rulesDir }));
}
