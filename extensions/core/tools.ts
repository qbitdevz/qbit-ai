// Which tools the session holds, for the records' `needs: [tool:<name>]`. No Pi imports: `pi` is a structural type.
// Spike (docs/build/phase4/01-rule-records.md, "Build step 1"): at `before_agent_start` every extension has registered its tools;
// `pi.getAllTools()` lists inactive tools too (Pi's `powershell`, `grep`, ...), so the declared set is `pi.getActiveTools()`.
import type { RecordSet } from "./records.ts";

interface ToolHost {
  getActiveTools?: () => string[];
  getAllTools?: () => { name: string }[];
}

/** `codegraph` is reached through an MCP proxy or a `codegraph*` tool: either one counts as the tool being present. */
const CODEGRAPH = /^(codegraph|mcp)/;

/** Every tool name a record asks for. */
export function toolsNamedBy(set: RecordSet): Set<string> {
  const names = new Set<string>();
  for (const r of set.records) for (const n of r.needs) if (n.startsWith("tool:")) names.add(n.slice(5));
  return names;
}

/**
 * The tools present now. A host that offers no listing (a test double, an older Pi) is taken to hold every tool the records name,
 * which is the render the core had before gating existed.
 */
export function presentTools(pi: ToolHost, set: RecordSet): Set<string> {
  let names: string[] | undefined;
  try {
    if (typeof pi.getActiveTools === "function") names = pi.getActiveTools();
    else if (typeof pi.getAllTools === "function") names = pi.getAllTools().map((t) => t.name);
  } catch {
    names = undefined;
  }
  if (names === undefined) return toolsNamedBy(set);
  const out = new Set(names);
  if (names.some((n) => CODEGRAPH.test(n))) out.add("codegraph");
  return out;
}
