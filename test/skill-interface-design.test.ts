import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { a15 } from "../extensions/guards/a15.ts";

const root = resolve(import.meta.dirname, "..");
const skillDir = join(root, "skills", "interface-design");
const skillPath = join(skillDir, "SKILL.md");
const read = (p: string) => readFileSync(p, "utf8");

function frontmatter(text: string): Record<string, string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  assert.ok(m, "frontmatter");
  const out: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const k = /^([a-z-]+):\s*(.*)$/.exec(line);
    if (k) out[k[1]] = k[2].replace(/^"([\s\S]*)"$/, "$1");
  }
  return out;
}

test("S2 the skill exists and its name is the directory name, in the Pi name format", () => {
  assert.ok(existsSync(skillPath));
  const fm = frontmatter(read(skillPath));
  assert.equal(fm.name, "interface-design");
  assert.match(fm.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(fm.name.length <= 64);
});

test("S2 the description is within the Pi limit and says when to use it", () => {
  const d = frontmatter(read(skillPath)).description;
  assert.ok(d && d.length <= 1024);
  assert.match(d, /^Use when/);
  assert.match(d, /design\/system\.md/);
});

test("S2 package.json ships the interface-design skill through pi.skills (the bcdd skill comes with its module)", () => {
  const pkg = JSON.parse(read(join(root, "package.json")));
  assert.ok(pkg.pi.skills.includes("./skills/interface-design"));
  assert.ok(statSync(join(root, "skills")).isDirectory());
  assert.ok(pkg.pi.extensions.length >= 2, "extensions kept");
});

test("S2 the A15 refusal names the skill exactly as the skill is called", () => {
  const dir = resolve(root, "no-such-project").split("\\").join("/");
  const res = a15.run({
    tool: "write",
    input: {},
    paths: [`${dir}/src/App.tsx`],
    cwd: dir,
    projectRoot: dir,
    vcs: "none",
    isChild: false,
    settings: { interface: {} },
  } as any) as any;
  assert.equal(res.kind, "deny");
  assert.ok(res.reason.includes(`the ${frontmatter(read(skillPath)).name} skill`));
});

test("S2 the skill is at most 6,000 bytes", () => {
  const n = Buffer.byteLength(read(skillPath));
  assert.ok(n <= 6000, String(n));
});

test("S2 the skill covers every item design-step asks for", () => {
  const t = read(skillPath);
  const needs: [string, RegExp][] = [
    ["the system file", /design\/system\.md/],
    ["directions folder", /design\/<slug>\/NN-<name>\.html/],
    ["two directions", /Two directions/],
    ["three for the system", /three directions/i],
    ["none line", /Design system: none\. Decided by the owner on <date>\./],
    ["only the user states none", /only the user/i],
    ["empty and error states", /empty and error/],
    ["viewports", /1440 and 390/],
    ["live library check", /registry or the official\s+documentation/],
    ["self-check", /After building/],
    ["defaults list", /## Defaults/],
    ["playwright missing", /Playwright\s+is missing, say the check did not run/],
    ["template pointer", /`design-system\.md`/],
  ];
  for (const [name, re] of needs) assert.match(t, re, name);
});

test("S2 the template has the sections of design-step 4.1 in order and no unresolved placeholders", () => {
  const tpl = read(join(skillDir, "design-system.md"));
  const order = [
    "# Design system:",
    "## Principles",
    "## Color",
    "## Type",
    "## Space, radius, shadow, motion",
    "## Components",
    "## Libraries",
    "## Platform features in use",
    "## Not in this project",
    "## Changes",
  ];
  let at = -1;
  for (const h of order) {
    const i = tpl.indexOf(h);
    assert.ok(i > at, h);
    at = i;
  }
  for (const f of [read(skillPath), tpl]) assert.doesNotMatch(f, /\{[RP]\}/);
});

function words(t: string) {
  return t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
}

test("S2 no 12-word run of the skill appears in gentle-design or frontend-design (when installed)", (t) => {
  const roots = [join(homedir(), ".agents", "skills"), join(homedir(), ".pi", "agent", "skills"), join(homedir(), ".claude", "skills")];
  const others: string[] = [];
  for (const r of roots) {
    for (const name of ["gentle-design", "frontend-design"]) {
      const f = join(r, name, "SKILL.md");
      if (existsSync(f)) others.push(read(f));
    }
  }
  if (others.length === 0) return t.skip("no reference skills installed");
  const grams = new Set<string>();
  for (const o of others) {
    const w = words(o);
    for (let i = 0; i + 12 <= w.length; i++) grams.add(w.slice(i, i + 12).join(" "));
  }
  const mine = words(read(skillPath));
  for (let i = 0; i + 12 <= mine.length; i++) assert.ok(!grams.has(mine.slice(i, i + 12).join(" ")), mine.slice(i, i + 12).join(" "));
});
