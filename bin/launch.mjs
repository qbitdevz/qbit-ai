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

/** Quote one argument for cmd.exe (needed because `pi` is a `.cmd` shim on Windows). */
export function quoteForCmd(arg) {
  if (arg !== "" && !/[\s"]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}
