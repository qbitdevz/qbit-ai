// A12: the credential guard (docs/build/wave1/03-credential-guard.md). Pure; no Pi imports.
//
// Ported from gentle-pi 5.0.0 (D36):
//   - lib/sensitive-paths.ts (SENSITIVE_PATH_PATTERNS, matchesSensitivePathPattern)
//   - extensions/gentle-ai.ts (shellCommandWords, findSensitiveCommandPath, evaluateSensitivePathTool,
//     collectPathInputs, normalizePolicyPath)
// Copyright (c) 2025 Mario Zechner. MIT License.
//
// Differences from the source (the specification wins, D34 and D35):
//   - The list is matched on path segments, not regular expressions, and always case-insensitively.
//   - `.env*` means a file name starting with `.env` (the source needed `.env` then `.`, `_`, `-` or
//     the end); `.env.example`, `.env.sample` and `.env.template` are exempt.
//   - The two messages are qbit-ai's own, with or without qbit-vault; the source named the path.
//   - The verdict is a qbit-ai deny with the event detail `matched <pattern> via <tool>`, never the path.
//   - Not ported: the desktop action folders (a gentle-shell product feature), the execution-surface
//     and delivered-test checks, the verifier-preparer shared list, permission modes, the realpath
//     check, and the tools `bash_background` and `monitor` (qbit-ai guards `bash`).
//   - Path tools read the raw path strings of the call, not the absolute ones, so a project that
//     lives under a folder named `secrets` is not blocked as a whole.
//   - `grep` and `find` also check their `glob` (and for `find`, `pattern`) argument.
//   - qbit-vault presence: executable on PATH (checked once per guard instance, on first use) or the
//     home setting `vault: "qbit-vault"`.
import { accessSync, constants, statSync } from "node:fs";
import { delimiter, join } from "node:path";
import type { GuardDef, GuardInput, GuardResult } from "./types.ts";

type Pattern = { label: string; test: (segments: string[]) => boolean };

const hasSeq = (segs: string[], seq: string[]) =>
  segs.some((_s, i) => seq.every((part, j) => segs[i + j] === part));
const seq = (label: string, parts: string[]): Pattern => ({ label, test: (s) => hasSeq(s, parts) });
const last = (s: string[]) => s[s.length - 1] ?? "";
const ENV_TEMPLATES = new Set([".env.example", ".env.sample", ".env.template"]);

export const CREDENTIAL_PATTERNS: readonly Pattern[] = [
  seq(".ssh", [".ssh"]),
  seq(".credentials", [".credentials"]),
  seq("library/keychains", ["library", "keychains"]),
  seq(".aws/credentials", [".aws", "credentials"]),
  seq(".config/gh/hosts.yml", [".config", "gh", "hosts.yml"]),
  seq(".config/gh/hosts.yaml", [".config", "gh", "hosts.yaml"]),
  seq("secrets/", ["secrets"]),
  { label: ".env*", test: (s) => last(s).startsWith(".env") && !ENV_TEMPLATES.has(last(s)) },
  { label: ".envrc", test: (s) => last(s) === ".envrc" },
  { label: ".netrc", test: (s) => last(s) === ".netrc" },
  { label: "auth.json", test: (s) => last(s) === "auth.json" },
  ...["pem", "key", "p12", "pfx"].map(
    (ext): Pattern => ({ label: `*.${ext}`, test: (s) => last(s).endsWith(`.${ext}`) }),
  ),
];

/** The label of the first pattern a path matches, or undefined. Case-insensitive; `/` and `\` separate. */
export function matchCredentialPath(path: string): string | undefined {
  const segments = path.trim().toLowerCase().split(/[\\/]+/).filter((s) => s !== "");
  if (segments.length === 0) return undefined;
  return CREDENTIAL_PATTERNS.find((p) => p.test(segments))?.label;
}

const SEPARATORS = new Set([";", "|", "&", "(", ")", "<", ">"]);

/** Shell words: split on whitespace and `; | & < > ( )`, quotes removed; `escapes` also drops backslash escapes. */
export function shellWords(command: string, escapes = true): string[] {
  const words: string[] = [];
  let word = "";
  let started = false;
  const flush = () => {
    if (started) words.push(word);
    word = "";
    started = false;
  };
  for (let i = 0; i < command.length; i += 1) {
    const c = command[i] as string;
    if (c === "'") {
      started = true;
      const end = command.indexOf("'", i + 1);
      word += command.slice(i + 1, end < 0 ? command.length : end);
      i = end < 0 ? command.length : end;
      continue;
    }
    if (c === '"') {
      started = true;
      let end = command.indexOf('"', i + 1);
      while (end > 0 && command[end - 1] === "\\") end = command.indexOf('"', end + 1);
      word += command.slice(i + 1, end < 0 ? command.length : end);
      i = end < 0 ? command.length : end;
      continue;
    }
    if (escapes && c === "\\" && i + 1 < command.length) {
      i += 1;
      word += command[i] as string;
      started = true;
      continue;
    }
    if (SEPARATORS.has(c) || /\s/.test(c)) {
      flush();
      continue;
    }
    word += c;
    started = true;
  }
  flush();
  return words;
}

const looksLikePath = (w: string) => /[/\\.~]/.test(w);

/** The first pattern a shell command's words match, or undefined. */
export function matchCredentialCommand(command: string): string | undefined {
  for (const escapes of [true, false]) {
    for (const word of shellWords(command, escapes)) {
      if (!looksLikePath(word)) continue;
      // A path glued to a prefix in one word (`@.env`, `--file=.env`, `HEAD:.env`, `VAR=.env`): the
      // whole word first (a Windows drive path stays whole), then each part split on = : @.
      // `--include=.env` only filters names, so it is not split (the source test allows it).
      const filter = /^--(?:include|exclude|exclude-dir|glob|iglob)=/.test(word);
      const hit = matchCredentialPath(word) ?? (filter ? undefined : word.split(/[=:@]/).map(matchCredentialPath).find(Boolean));
      if (hit) return hit;
    }
  }
  return undefined;
}

const PATH_KEYS = ["path", "file_path", "file", "filePath"];
const PATH_LIST_KEYS = ["paths", "files", "filePaths"];

function rawPaths(tool: string, input: Record<string, unknown>): string[] {
  const out: string[] = [];
  const add = (v: unknown) => {
    if (typeof v === "string" && v !== "") out.push(v);
  };
  for (const k of PATH_KEYS) add(input[k]);
  for (const k of PATH_LIST_KEYS) if (Array.isArray(input[k])) (input[k] as unknown[]).forEach(add);
  if (tool === "grep" || tool === "find") add(input.glob);
  if (tool === "find") add(input.pattern);
  return out;
}

const PATH_TOOLS = new Set(["read", "write", "edit", "grep", "find", "ls"]);

export const VAULT_MESSAGE = (pattern: string) =>
  `A12 Blocked: this path matches "${pattern}", a credential file. The agent never reads or writes credential files. Use qbit-vault to use the credential without seeing it.`;
export const NO_VAULT_MESSAGE = (pattern: string) =>
  `A12 Blocked: this path matches "${pattern}", a credential file. The agent never reads or writes credential files. Ask the user how they want to provide what you need; never ask them to paste a secret into the conversation.`;

/** True when an executable `qbit-vault` is on PATH. */
export function vaultOnPath(env: Record<string, string | undefined> = process.env, platform: NodeJS.Platform = process.platform): boolean {
  const path = env.PATH ?? env.Path ?? "";
  const exts = platform === "win32" ? ["", ...(env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";").filter(Boolean)] : [""];
  for (const dir of path.split(delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const file = join(dir, `qbit-vault${ext}`);
      try {
        if (!statSync(file).isFile()) continue;
        if (platform !== "win32") accessSync(file, constants.X_OK);
        return true;
      } catch {
        // not here
      }
    }
  }
  return false;
}

export function makeA12(opts: { vaultOnPath?: () => boolean } = {}): GuardDef {
  const probe = opts.vaultOnPath ?? (() => vaultOnPath());
  let cached: boolean | undefined;
  const vaultPresent = (g: GuardInput) => {
    cached ??= probe();
    return cached || g.settings.vault === "qbit-vault";
  };
  return {
    id: "A12",
    run: (g): GuardResult => {
      let pattern: string | undefined;
      if (PATH_TOOLS.has(g.tool)) {
        for (const p of rawPaths(g.tool, g.input)) {
          pattern = matchCredentialPath(p);
          if (pattern) break;
        }
      } else if (g.tool === "bash" && g.command) {
        pattern = matchCredentialCommand(g.command);
      }
      if (!pattern) return { kind: "allow" };
      return {
        kind: "deny",
        id: "A12",
        reason: vaultPresent(g) ? VAULT_MESSAGE(pattern) : NO_VAULT_MESSAGE(pattern),
        detail: `matched ${pattern} via ${g.tool}`,
      };
    },
  };
}

export const A12: GuardDef = makeA12();
