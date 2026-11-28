// The four worker roles (docs/build/delegation/01-runner.md section 2). No Pi imports.
// A role body never mentions the core, levels or modes (R45): a worker is told only its job and its report.
// The bodies are rendered from the role records (rules/records/ROLE-<role>.md, extensions/core/render.ts `renderRole`).
import { packageRecords } from "../core/declarations.ts";
import { renderRole } from "../core/render.ts";

export type Role = "explore" | "worker" | "verify" | "review";
export const ROLES: readonly Role[] = ["explore", "worker", "verify", "review"];
export const isRole = (x: unknown): x is Role => typeof x === "string" && (ROLES as readonly string[]).includes(x);

export type RoleDef = {
  tools: string[];
  /** Pi's own context files (AGENTS.md) are kept for roles that write or run code. */
  contextFiles: boolean;
  defaultModel: string;
  defaultTurns: number;
  defaultSilentMinutes: number;
  body: string;
};

const body = (role: Role) => renderRole(packageRecords(), role);

export const ROLE_DEFS: Record<Role, RoleDef> = {
  explore: {
    tools: ["read", "grep", "find", "ls"],
    contextFiles: false,
    defaultModel: "claude-haiku-5-5",
    defaultTurns: 12,
    defaultSilentMinutes: 5,
    body: body("explore"),
  },
  worker: {
    tools: ["read", "grep", "find", "ls", "edit", "write", "bash"],
    contextFiles: true,
    defaultModel: "claude-sonnet-5-5",
    defaultTurns: 40,
    defaultSilentMinutes: 10,
    body: body("worker"),
  },
  verify: {
    tools: ["read", "grep", "find", "ls", "bash"],
    contextFiles: true,
    defaultModel: "claude-opus-5-5",
    defaultTurns: 30,
    defaultSilentMinutes: 10,
    body: body("verify"),
  },
  review: {
    tools: ["read", "grep", "find", "ls"],
    contextFiles: false,
    defaultModel: "claude-opus-5-5",
    defaultTurns: 20,
    defaultSilentMinutes: 10,
    body: body("review"),
  },
};
