// Reads the JSON event stream of a child (Pi docs: json.md) into what the runner needs. Pure; never throws.

export type ReducerState = {
  turns: number;
  sessionId?: string;
  lastText?: string;
  /** Error carried by the last assistant message (a provider stop, quota), if any. */
  error?: string;
  settled: boolean;
  aborted: boolean;
  /** write and edit calls seen, in order, without repeats. */
  touched: string[];
  /** Tool executions started and not ended. */
  toolsRunning: number;
};

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((c) => c && typeof c === "object" && (c as any).type === "text" && typeof (c as any).text === "string")
    .map((c) => (c as any).text as string)
    .join("");
}

export function createReducer() {
  const state: ReducerState = { turns: 0, settled: false, aborted: false, touched: [], toolsRunning: 0 };
  const feed = (line: string): void => {
    let ev: any;
    try {
      ev = JSON.parse(line);
    } catch {
      return;
    }
    if (!ev || typeof ev !== "object") return;
    switch (ev.type) {
      case "session":
        if (typeof ev.id === "string") state.sessionId = ev.id;
        break;
      case "turn_start":
        state.turns += 1;
        break;
      case "message_end": {
        const m = ev.message;
        if (m && m.role === "assistant") {
          state.lastText = textOf(m.content);
          if (m.stopReason === "error" || m.stopReason === "aborted") {
            state.error =
              typeof m.errorMessage === "string" && m.errorMessage !== "" ? m.errorMessage : `the model stopped: ${m.stopReason}`;
          } else {
            state.error = undefined;
          }
        }
        break;
      }
      case "tool_execution_start": {
        state.toolsRunning += 1;
        if (ev.toolName === "write" || ev.toolName === "edit") {
          const a = ev.args ?? {};
          const p = typeof a.path === "string" ? a.path : typeof a.file_path === "string" ? a.file_path : undefined;
          if (p && !state.touched.includes(p)) state.touched.push(p);
        }
        break;
      }
      case "tool_execution_end":
        state.toolsRunning = Math.max(0, state.toolsRunning - 1);
        break;
      case "agent_settled":
        state.settled = true;
        state.aborted = ev.aborted === true;
        break;
    }
  };
  return { feed, state };
}
