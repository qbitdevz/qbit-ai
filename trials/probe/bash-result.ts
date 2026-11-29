// Build step 1 probe of unit 5 (docs/build/phase4/05-claims-against-events.md 3.1): what a `tool_result` of the real `bash` tool
// carries for a command that exits 0 and one that exits non-zero. Writes one JSON line per bash result to QBIT_PROBE_LOG: the
// `isError` flag, the keys of the event and of `details`, and the last line of the text with digits only (no output is kept).
// Not part of qbit-ai; loaded only with `-e` by test/evidence-bash.test.mjs.
import { appendFileSync } from "node:fs";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function probe(pi: ExtensionAPI) {
  const file = process.env.QBIT_PROBE_LOG;
  pi.on("tool_result", (e: any) => {
    if (!file || String(e.toolName).toLowerCase() !== "bash") return;
    const text = (e.content ?? []).map((c: any) => (typeof c?.text === "string" ? c.text : "")).join("");
    appendFileSync(
      file,
      JSON.stringify({
        command: String(e.input?.command ?? ""),
        isError: e.isError,
        keys: Object.keys(e).sort(),
        detailKeys: Object.keys(e.details ?? {}).sort(),
        exitLine: text.split(/\r?\n/).filter((l: string) => /exit|code/i.test(l)).map((l: string) => l.replace(/\d+/g, "N")),
      }) + "\n",
    );
  });
}
