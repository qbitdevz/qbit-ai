// Reading and validating the two settings files (00-foundation.md section 3). No Pi imports.
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_WRITER_AGENTS, GUARD_IDS, type GuardId, type Settings } from "./types.ts";

export type Env = Record<string, string | undefined>;

export function defaultSettings(): Settings {
  return { guards: {}, interface: {}, writerAgents: [...DEFAULT_WRITER_AGENTS], contract: {}, modules: {}, integrations: {}, close: {}, testRunners: [] };
}

/** qbit home: `QBIT_HOME`, else Pi's agent dir (the launcher sets it to the same place), else `~/.qbit-ai/agent`. */
export function qbitHome(env: Env, userHome: string): string {
  return env.QBIT_HOME || env.PI_CODING_AGENT_DIR || join(userHome, ".qbit-ai", "agent");
}

export const homeSettingsPath = (home: string) => join(home, "settings.json");
export const projectSettingsPath = (projectRoot: string) => join(projectRoot, ".qbit", "settings.json");

function stringList(v: unknown): string[] | undefined {
  return Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]) : undefined;
}

type Read = { json?: Record<string, unknown>; error?: string };

function readJson(file: string): Read {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    return { error: (e as Error).message };
  }
  try {
    const json = JSON.parse(text);
    if (json === null || typeof json !== "object" || Array.isArray(json)) return { error: "not a JSON object" };
    return { json };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export type LoadedSettings = { settings: Settings; notes: string[] };

/** Never throws. Missing or broken files give defaults (every guard on); `notes` are the lines for session start. */
export function loadSettings(homeFile: string, projectFile: string): LoadedSettings {
  const settings = defaultSettings();
  const notes: string[] = [];

  const home = readJson(homeFile);
  if (home.error) notes.push(`${homeFile} does not parse (${home.error}); all guards stay on.`);
  else if (home.json) {
    const mods = home.json.modules;
    if (mods && typeof mods === "object" && !Array.isArray(mods)) {
      const b = (mods as Record<string, unknown>).bcdd;
      if (b === "on" || b === "off") settings.modules.bcdd = b;
    }
    const integ = home.json.integrations;
    if (integ && typeof integ === "object" && !Array.isArray(integ)) {
      const v = (integ as Record<string, unknown>).vault;
      // The name goes into a message the model reads: a plain tool name only.
      if (typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(v)) settings.integrations.vault = v;
    }
    const close = home.json.close;
    if (close && typeof close === "object" && !Array.isArray(close)) {
      const ext = stringList((close as Record<string, unknown>).docExtensions);
      // extensions only: a few letters or digits, so the list cannot widen into a pattern
      if (ext) settings.close.docExtensions = ext.map((e) => e.replace(/^\./, "")).filter((e) => /^[A-Za-z0-9]{1,8}$/.test(e));
    }
    const runners = stringList(home.json.testRunners);
    // plain commands only: words of letters, digits and . / _ - : = @, at most 60 characters, at most 12 of them
    if (runners) settings.testRunners = runners.map((r) => r.trim()).filter((r) => /^[\w@./:=-]+(?: [\w@./:=-]+)*$/.test(r) && r.length <= 60).slice(0, 12);
    const g = home.json.guards;
    if (g && typeof g === "object" && !Array.isArray(g)) {
      for (const id of GUARD_IDS) {
        const v = (g as Record<string, unknown>)[id];
        if (v === "on" || v === "off") settings.guards[id as GuardId] = v;
      }
    }
  }

  const project = readJson(projectFile);
  if (project.error) notes.push(`${projectFile} does not parse (${project.error}); defaults are used.`);
  else if (project.json) {
    const j = project.json;
    if ("guards" in j) notes.push(`.qbit/settings.json: "guards" is ignored here; guards are switched off only in ${homeFile}.`);
    const iface = j.interface;
    if (iface && typeof iface === "object" && !Array.isArray(iface)) {
      const i = iface as Record<string, unknown>;
      const ext = stringList(i.extensions);
      const exc = stringList(i.exclude);
      if (ext) settings.interface.extensions = ext;
      if (exc) settings.interface.exclude = exc;
    }
    const writers = stringList(j.writerAgents);
    if (writers) settings.writerAgents = writers;
    const c = j.contract;
    if (c && typeof c === "object" && !Array.isArray(c) && typeof (c as Record<string, unknown>).path === "string") {
      settings.contract.path = (c as { path: string }).path;
    }
  }

  for (const id of GUARD_IDS) {
    if (settings.guards[id] === "off") notes.push(`guard ${id} is off (${homeFile}).`);
  }
  return { settings, notes };
}

/** Signature of a file's state: modification time, or "none" when absent. Changes when the file is edited, created or removed. */
export function fileStamp(file: string): string {
  try {
    const s = statSync(file);
    return `${s.mtimeMs}:${s.size}`;
  } catch {
    return "none";
  }
}
