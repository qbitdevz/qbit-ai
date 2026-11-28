// The declaration of a qbit tool as its record writes it: the description and the parameter schema (plain data).
// The extensions read these instead of carrying the text in code; rendering is `renderTool` (docs/build/phase4/01-rule-records.md 3.3).
// No Pi imports. The records are read once per process, from the package's own rules folder.
import { fileURLToPath } from "node:url";
import { loadRecordSet } from "./records.ts";
import type { RecordSet } from "./records.ts";
import { renderTool } from "./render.ts";
import type { ToolDeclaration } from "./render.ts";

export const PACKAGE_RULES_DIR = fileURLToPath(new URL("../../rules", import.meta.url));

let records: RecordSet | undefined;
/** Every record of the package, loaded once. */
export function packageRecords(): RecordSet {
  records ??= loadRecordSet(PACKAGE_RULES_DIR);
  return records;
}

/** The declaration of one tool, from its record. */
export function toolDeclaration(name: string): ToolDeclaration {
  return renderTool(packageRecords(), name);
}
