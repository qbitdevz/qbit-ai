// Pure construction of the qbit-ai launch: home, environment and arguments. Starts nothing.
import { join, relative, isAbsolute, resolve } from "node:path";

/** qbit-ai's own Pi home: `QBIT_HOME`, else `~/.qbit-ai/agent`. Never Pi's `~/.pi`. */
export function resolveHome(env, userHome) {
  const home = env.QBIT_HOME ? resolve(env.QBIT_HOME) : join(userHome, ".qbit-ai", "agent");
  const rel = relative(join(userHome, ".pi"), home);
  if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`qbit-ai: QBIT_HOME must not be inside ${join(userHome, ".pi")} (Pi's own directory)`);
  }
  return home;
}

/**
 * `pi -e <package root> <user arguments>` with `PI_CODING_AGENT_DIR` set to qbit-ai's home.
 * `-e` loads a directory with a Pi manifest for this run only (docs/cli.md, docs/packages.md).
 */
export function buildLaunch({ env, argv, userHome, packageRoot }) {
  const home = resolveHome(env, userHome);
  return {
    command: "pi",
    args: ["-e", packageRoot, ...argv],
    env: { ...env, PI_CODING_AGENT_DIR: home },
    home,
  };
}

// cmd.exe metacharacters that must be caret-escaped (same set as the cross-spawn package).
const CMD_META = /([()\][%!^"`<>&|;, *?])/g;

/**
 * Quote one argument for a `.cmd` shim on Windows. Two layers: first for the C runtime that parses
 * the arguments in the end (backslashes before a quote are doubled, quotes are escaped, the whole is quoted),
 * then caret-escape every cmd.exe metacharacter. The caret layer is applied twice because the shim re-expands
 * `%*` through cmd.exe a second time.
 */
export function quoteForCmdShim(arg) {
  let a = String(arg);
  // A CR, LF or NUL ends the command line cmd.exe reads: everything after it is dropped (the `-e <package>` with it).
  if (/[\r\n\0]/.test(a)) throw new Error("qbit-ai: an argument holds a control character (CR, LF or NUL) and cannot be passed to the Windows shim");
  a = a.replace(/(\\*)"/g, '$1$1\\"');
  a = a.replace(/(\\+)$/, "$1$1");
  a = '"' + a + '"';
  return a.replace(CMD_META, "^$1").replace(CMD_META, "^$1");
}

/**
 * What to pass to `child_process.spawn`. On Windows `pi` is a `.cmd` shim, which needs a shell; Node
 * deprecates (DEP0190) an argument array together with `shell: true`, so the whole command line is built
 * here as one string and no array is passed. Elsewhere: the array as is, no shell.
 */
export function buildSpawn({ command, args }, platform = process.platform) {
  if (platform !== "win32") return { command, args, shell: false };
  return { command: [command, ...args.map(quoteForCmdShim)].join(" "), args: [], shell: true };
}
