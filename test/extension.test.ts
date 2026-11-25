import { test } from "node:test";
import assert from "node:assert/strict";
import qbitCore from "../extensions/qbit-core.ts";

type Handler = (event: any, ctx: any) => unknown;

function load(env: Record<string, string | undefined>) {
  const handlers = new Map<string, Handler>();
  const previous = { ...process.env };
  Object.assign(process.env, env);
  if (env.QBIT_MODE === undefined) delete process.env.QBIT_MODE;
  try {
    qbitCore({ on: (name: string, h: Handler) => handlers.set(name, h) } as any);
  } finally {
    process.env = previous;
  }
  return handlers;
}

test("S3 the extension appends the core once on before_agent_start", async () => {
  const handlers = load({ QBIT_MODE: undefined });
  const handler = handlers.get("before_agent_start");
  assert.ok(handler);
  const event = { systemPromptOptions: { cwd: "x" } as { appendSystemPrompt?: string } };
  const notes: string[] = [];
  const ctx = { hasUI: true, ui: { notify: (m: string) => notes.push(m) } };
  await handler(event, ctx);
  const first = event.systemPromptOptions.appendSystemPrompt;
  assert.match(first ?? "", /^# qbit-ai core/);
  assert.doesNotMatch(first ?? "", /\{R\}|\{P\}/);
  await handler(event, ctx);
  assert.equal(event.systemPromptOptions.appendSystemPrompt, first);
  assert.deepEqual(notes, []);
});

test("S4 an unknown QBIT_MODE is reported once and organic is used", async () => {
  const handler = load({ QBIT_MODE: "turbo" }).get("before_agent_start")!;
  const notes: string[] = [];
  const ctx = { hasUI: true, ui: { notify: (m: string) => notes.push(m) } };
  const a: { appendSystemPrompt?: string } = {};
  const b: { appendSystemPrompt?: string } = {};
  await handler({ systemPromptOptions: a }, ctx);
  await handler({ systemPromptOptions: b }, ctx);
  assert.match(a.appendSystemPrompt ?? "", /Mode: organic\./);
  assert.equal(a.appendSystemPrompt, b.appendSystemPrompt);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /turbo/);
});
