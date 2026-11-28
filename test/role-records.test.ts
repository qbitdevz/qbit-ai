// Phase 4 unit 1b: role records (docs/build/phase4/01-rule-records.md sections 3.1 and 3.3, test 11).
// A worker role body is rendered from rules/records/ROLE-<name>.md, with the fragments (`## role:<name>`) of other records.
// `role-bodies-before.json` holds the four hand-written bodies of main 61dad6f: the move keeps the words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadRecordSet, parseRecord } from "../extensions/core/records.ts";
import { contextFor, renderCore, renderRole } from "../extensions/core/render.ts";
import { ROLES, ROLE_DEFS } from "../extensions/delegation/roles.ts";

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
const before = JSON.parse(readFileSync(join(import.meta.dirname, "role-bodies-before.json"), "utf8")) as Record<string, string>;
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

const ROLE = (name: string, body: string) =>
  parseRecord(`---\nid: ROLE-${name}\nkind: text\nlayer: role\norder: 1\n---\n## role:${name}\n${body}\n`, `ROLE-${name}.md`);
const FRAGMENT_TEXT = "---\nid: L99\nkind: both\nlayer: core\norder: 995\n---\n## core\nL99 The high-risk list.\n## role:verify\nL99 The high-risk list.\n";
const FRAGMENT = parseRecord(FRAGMENT_TEXT, "L99.md");

test("TR-5 there is one role record per role, and the body of each is rendered from it", () => {
  assert.deepEqual(set.records.filter((r) => r.layer === "role").map((r) => r.id).sort(), ROLES.map((r) => `ROLE-${r}`).sort());
  for (const role of ROLES) assert.equal(ROLE_DEFS[role].body, renderRole(set, role), role);
});

test("TR-5 the rendered bodies are the words the hand-written ones had", () => {
  for (const role of ROLES) assert.equal(renderRole(set, role), before[role], role);
});

test("TR-5 a role record names its role, a missing record fails, and the report shape is written once", () => {
  assert.throws(() => renderRole(set, "poet" as any), /no role record/);
  assert.throws(() => parseRecord("---\nid: ROLE-explore\nkind: text\nlayer: role\norder: 1\n---\n## role:worker\nx\n", "ROLE-explore.md"), /role/);
  const shape = set.snippets["report-shape"];
  assert.ok(shape, "the snippet report-shape holds the sentence every role shares");
  for (const role of ROLES) assert.ok(renderRole(set, role).includes(shape), role);
  for (const r of set.records) for (const [name, text] of r.sections) assert.equal(text.includes(shape), false, `${r.id} ${name} repeats the report shape`);
});

// ---- test 11

test("TR-6 a role body never contains the core, a level or a mode (R45), and stays within 1,600 bytes", () => {
  // A fragment (`## role:<name>`) is written in the core and in the role on purpose: the L01 list of unit 4 is one source for both.
  const fragments = new Set(set.records.flatMap((r) => (r.layer === "role" ? [] : [...r.sections].filter(([k]) => k.startsWith("role:")).map(([, t]) => t))));
  const coreLines = renderCore(set, contextFor({ mode: "full-delegation" })).split("\n").filter((l) => l.trim().split(/\s+/).length >= 6 && !fragments.has(l));
  assert.ok(coreLines.length > 20);
  for (const role of ROLES) {
    const body = renderRole(set, role);
    assert.ok(bytes(body) <= 1600, `${role}: ${bytes(body)} bytes`);
    assert.doesNotMatch(body, /qbit-ai core|\bRoutine\b|\bTracked\b|\bSensitive\b|organic|full delegation|full-delegation|\bMode:/i, role);
    for (const line of coreLines) assert.equal(body.includes(line), false, `${role} holds the core line "${line.slice(0, 40)}"`);
  }
});

test("TR-6 a fragment (## role:<name>) of any record is in that role's body exactly as the record writes it, and as the core does", () => {
  const withFragment = { ...set, records: [...set.records.filter((r) => r.id !== "ROLE-verify" && r.id !== "L01"), ROLE("verify", "You verify.\n{{fragments}}\nEnd."), FRAGMENT] };
  const body = renderRole(withFragment, "verify");
  assert.equal(body, "You verify.\nL99 The high-risk list.\nEnd.");
  assert.ok(renderCore(withFragment, contextFor({})).includes(FRAGMENT.sections.get("role:verify")!));
  assert.equal(renderRole(withFragment, "explore"), before.explore, "a fragment for verify is not in the explorer's body");
  // every real fragment follows the same rule (L01, unit 4, is in the verify and review bodies)
  for (const r of set.records) {
    for (const [name, text] of r.sections) {
      if (!name.startsWith("role:") || r.layer === "role") continue;
      assert.ok(renderRole(set, name.slice(5) as any).includes(text), `${r.id} ${name}`);
      assert.ok(renderCore(set, contextFor({})).includes(text), `${r.id} is in the core as in the role`);
    }
  }
});

test("TR-6 a fragment with no {{fragments}} place in the body fails instead of being dropped", () => {
  const forExplore = parseRecord(FRAGMENT_TEXT.replace("role:verify", "role:explore"), "L99.md");
  const broken = { ...set, records: [...set.records, forExplore] };
  assert.throws(() => renderRole(broken, "explore"), /fragments/);
});
