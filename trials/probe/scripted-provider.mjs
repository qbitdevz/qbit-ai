// A scripted model for CI (docs/build/phase4/02-eval-kit.md 3.2 and docs/build/phase0/01-phase0.md 2.5): a local
// OpenAI-compatible server on 127.0.0.1 that answers each `POST /v1/chat/completions` with the next scripted step, in
// server-sent events. A step is { text } or { tool, args }. No network, no key. When the steps run out it answers with a
// plain closing text, so a session always ends.
import { createServer } from "node:http";

const chunk = (obj) => `data: ${JSON.stringify({ id: "chatcmpl-scripted", object: "chat.completion.chunk", created: 0, model: "scripted-1", ...obj })}\n\n`;
const USAGE = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 };

/** The SSE body of one step. */
export function sseFor(step) {
  if (step.tool !== undefined) {
    const call = { index: 0, id: `call_${Math.random().toString(36).slice(2, 10)}`, type: "function", function: { name: step.tool, arguments: JSON.stringify(step.args ?? {}) } };
    return (
      chunk({ choices: [{ index: 0, delta: { role: "assistant", content: null, tool_calls: [call] }, finish_reason: null }] }) +
      chunk({ choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" }], usage: USAGE }) +
      "data: [DONE]\n\n"
    );
  }
  return (
    chunk({ choices: [{ index: 0, delta: { role: "assistant", content: step.text ?? "" }, finish_reason: null }] }) +
    chunk({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: USAGE }) +
    "data: [DONE]\n\n"
  );
}

/** Starts the server. Returns { url (ends in /v1), requests (a getter), close() }. */
export function startScriptedProvider(steps) {
  const queue = [...steps];
  let requests = 0;
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      if (req.method !== "POST" || !req.url?.endsWith("/chat/completions")) {
        res.writeHead(404).end();
        return;
      }
      requests++;
      const step = queue.shift() ?? { text: "Scripted steps are over." };
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
      res.end(sseFor(step));
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}/v1`,
        get requests() {
          return requests;
        },
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

/** The `models.json` that declares the server as a provider (the spike of docs/build/phase0/01-phase0.md 2.5). */
export function modelsJson(url) {
  return {
    providers: {
      scripted: {
        baseUrl: url,
        api: "openai-completions",
        apiKey: "scripted-not-a-key",
        models: [{ id: "scripted-1", name: "Scripted", reasoning: false, input: ["text"], contextWindow: 32000, maxTokens: 4096, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }],
      },
    },
  };
}
