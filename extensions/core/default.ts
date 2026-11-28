// The core a default Pi session receives (every tool present, organic, no module), rendered from the repository's records.
// For tests and the meter: they ask for the text instead of reading a file.
import { PACKAGE_RULES_DIR } from "./declarations.ts";
import { loadRecordSet } from "./records.ts";
import { contextFor, renderCore } from "./render.ts";

export { PACKAGE_RULES_DIR };

export function defaultCore(rulesDir: string = PACKAGE_RULES_DIR): string {
  return renderCore(loadRecordSet(rulesDir), contextFor({ rulesDir }));
}
