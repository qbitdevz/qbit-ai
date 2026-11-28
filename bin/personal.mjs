// First-run import of the user's own rules into qbit-ai's home (D23, D25, D40). Pure of Pi; the launcher calls it.
import * as nodeFs from "node:fs";
import { join } from "node:path";

/** Comments that open a block another tool manages: `<!-- ns:name ... -->` (a space after the colon is not one). */
const OPEN = /<!--\s*([a-z0-9][a-z0-9-]*):[a-z0-9][^\s>]*[^>]*-->/i;

/**
 * Remove the blocks other tools manage: from an opening comment to the next closing comment of the same
 * namespace (`<!-- /ns:... -->`), both included, plus the line break after the closing one. An opening comment
 * with no closing one stays, as does everything else.
 */
export function stripManagedBlocks(text) {
  let out = "";
  let rest = text;
  let removed = 0;
  for (;;) {
    const open = OPEN.exec(rest);
    if (!open) return { text: out + rest, removed };
    const after = open.index + open[0].length;
    const close = new RegExp(`<!--\\s*/${open[1]}:[^>]*-->(?:\\r?\\n)?`, "i").exec(rest.slice(after));
    if (!close) {
      out += rest.slice(0, after);
      rest = rest.slice(after);
      continue;
    }
    out += rest.slice(0, open.index);
    rest = rest.slice(after + close.index + close[0].length);
    removed++;
  }
}

/**
 * When `<home>/AGENTS.md` does not exist, copy the user's own rules file into it, once. Never overwrites.
 * The text goes to a temporary file in the same folder first and is put in place only when complete, so a failed
 * write never leaves a truncated AGENTS.md; the temporary file is removed on failure. Placing it fails if the
 * target appeared meanwhile (hard link, which is exclusive), so an existing file is never replaced.
 * `fs` is injectable for tests. Returns `{ status, line? }`; `line` is the one line the launcher prints. Never throws.
 * status: "exists" (nothing done), "no-source", "imported", "failed".
 */
export function importPersonal({ env, userHome, home, fs = nodeFs }) {
  const { existsSync, readFileSync } = fs;
  const target = join(home, "AGENTS.md");
  if (existsSync(target)) return { status: "exists" };
  const named = env.QBIT_PERSONAL_SOURCE;
  const source = named ? named : join(userHome, ".pi", "agent", "AGENTS.md");
  if (!existsSync(source)) {
    return named
      ? { status: "no-source", line: `qbit-ai: QBIT_PERSONAL_SOURCE ${source} does not exist; no personal rules imported` }
      : { status: "no-source" };
  }
  const temp = join(home, `.AGENTS.md.${process.pid}.${Date.now()}.tmp`);
  try {
    const { text, removed } = stripManagedBlocks(readFileSync(source, "utf8"));
    try {
      fs.writeFileSync(temp, text, { flag: "wx" });
      try {
        fs.linkSync(temp, target); // fails with EEXIST when the target exists: never overwrites
      } catch (error) {
        if (error && error.code === "EEXIST") throw error;
        // no hard links here (some file systems): check again, then rename
        if (existsSync(target)) throw Object.assign(new Error("exists"), { code: "EEXIST" });
        fs.renameSync(temp, target);
      }
    } finally {
      try {
        fs.unlinkSync(temp);
      } catch {
        // already renamed or never created
      }
    }
    const bytes = Buffer.byteLength(text);
    return {
      status: "imported",
      line: `qbit-ai: imported your rules from ${source} into ${target} (${bytes} bytes; ${removed} managed blocks left out). The copy is yours; qbit-ai will not rewrite it.`,
    };
  } catch (error) {
    if (error && error.code === "EEXIST") return { status: "exists" };
    return { status: "failed", line: `qbit-ai: could not import personal rules: ${error?.message ?? error}` };
  }
}
