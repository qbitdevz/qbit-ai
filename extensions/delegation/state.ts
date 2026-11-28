// One runner per process, shared by qbit-delegation.ts (the tools) and qbit-guards.ts (R09, A08).
// Pi loads each extension file on its own, so the link is a global slot, not a module variable.
import type { DelegationSource } from "../guards/types.ts";
import type { Runner } from "./runner.ts";

const KEY = Symbol.for("qbit-ai.delegation");

type Slot = { runner?: Runner };
const slot = (): Slot => {
  const g = globalThis as Record<symbol, unknown>;
  return (g[KEY] ??= {}) as Slot;
};

export const setSharedRunner = (runner: Runner | undefined): void => {
  slot().runner = runner;
};

/** What the guards may ask the runner; undefined until the delegation extension has registered one. */
export const sharedSource = (): DelegationSource | undefined => {
  const r = slot().runner;
  return r ? { running: () => r.running(), continuable: (unit, cwd) => r.continuable(unit, cwd) } : undefined;
};
