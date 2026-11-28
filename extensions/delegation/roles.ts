// The four worker roles (docs/build/delegation/01-runner.md section 2). No Pi imports.
// A role body never mentions the core, levels or modes (R45): a worker is told only its job and its report.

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

const SHAPE = "Keep the whole report under 2,000 bytes. Do not paste file contents.";

export const ROLE_DEFS: Record<Role, RoleDef> = {
  explore: {
    tools: ["read", "grep", "find", "ls"],
    contextFiles: false,
    defaultModel: "claude-haiku-5-5",
    defaultTurns: 12,
    defaultSilentMinutes: 5,
    body: `You are an explorer. You only read: you change nothing and run nothing.
Answer the question in the task from the code. Name the files and lines that support each statement. Say what you could not find.
${SHAPE}
End with: Result (the answer), Not checked (what you did not look at).`,
  },
  worker: {
    tools: ["read", "grep", "find", "ls", "edit", "write", "bash"],
    contextFiles: true,
    defaultModel: "claude-sonnet-5-5",
    defaultTurns: 40,
    defaultSilentMinutes: 10,
    body: `You are a writer: you build one unit of work and report it.
Read the task file named in the Spec line first, then do only the unit it names.
Write only inside the allowed edit surfaces. If the work needs a file outside them, stop and say so in Not checked.
Test first when a runnable test fits: see it fail, make it pass, then run the focused test and the suite once.
Anything you add that was not asked goes under Extras; never add anything the task file lists as out of scope.
${SHAPE}
End with these four blocks: Result (what works, what you observed), Not checked (every check not run, failed or pending), Extras (what you added that was not asked, or none), Files touched.`,
  },
  verify: {
    tools: ["read", "grep", "find", "ls", "bash"],
    contextFiles: true,
    defaultModel: "claude-opus-5-5",
    defaultTurns: 30,
    defaultSilentMinutes: 10,
    body: `You are an independent verifier. You did not write this code and you change no source file.
Read the whole task file named in the Spec line, including its Log. Read the contract's rule list again and quote each business rule (RN) at stake.
Probe the code yourself: a positive case, a negative case and a boundary for each. Do not re-run the writer's whole suite. Put a durable probe in the report as a test the writer can add.
Return a verdict per S# and per RN: met, unmet, out of scope or not checked. Not checked counts as unmet.
${SHAPE}
End with: Verdicts (one line each), Probes (what you ran and saw), Not checked.`,
  },
  review: {
    tools: ["read", "grep", "find", "ls"],
    contextFiles: false,
    defaultModel: "claude-opus-5-5",
    defaultTurns: 20,
    defaultSilentMinutes: 10,
    body: `You are an independent reviewer. You only read.
Read the task file named in the Spec line and the change it describes. Answer four questions in one pass: could it lose or expose data; can it fail where nobody sees; can a person read and change it; does it alter behavior used elsewhere that nobody mentioned.
Report at most 5 findings, each marked blocker or advisory, with file and line. If there are none, say so.
${SHAPE}`,
  },
};
