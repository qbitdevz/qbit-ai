// A06, the question format as a tool (docs/build/wave3/01-wave3.md section 4). No Pi imports: `registerAsk` takes the
// small structural shape of `pi` and the schema, so tests drive it with fakes (the typebox schema lives in qbit-ask.ts).
// Pi API used (through the caller): `registerTool`, `on("input")`, `ctx.hasUI`, `ctx.ui.select`, `ctx.ui.input`.
import { clip, writeEvent } from "./events.ts";
import { rebuild } from "./task-state.ts";
import type { EventOutcome } from "./types.ts";

export const QUESTION_MAX = 240;
export const LABEL_MAX = 60;
export const LINE_MAX = 160;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 3;
export const MAX_QUESTIONS_PER_MESSAGE = 3;
export const MAX_MESSAGES_PER_FEATURE = 2;

export const ASK_DESCRIPTION =
  "Ask the user one real decision (R02): an ambiguity in what they asked, a conflict between rules, or a choice only they can make. Give 2 or 3 options, each with what happens if it is chosen, and your recommendation with its reason. At most 3 questions in one message and 2 question messages per feature; a worker that is cut off is asked about with cutoff: true. Technical choices are yours: decide and report them.";

export const NO_UI_TEXT =
  "No interface is available here, so the question was not asked. Ask it in your reply as text, in the same shape: one question, up to 3 options each with what happens if chosen, and your recommendation. Do not assume an answer.";
export const CLOSED_TEXT = "The user closed the question without an answer. Do not assume one.";
const OTHER = "Other: type my own answer";
const OVER_CAP = "Record what stays open in the task file (Assumptions) and go on with your recommendation.";

export type Ask = {
  question: string;
  options: { label: string; consequence: string }[];
  /** Index of the recommended option. */
  recommended: number;
  reason: string;
  cutoff: boolean;
};

type Parsed = { ok: true; ask: Ask } | { ok: false; why: string };

const oneLine = (v: unknown, field: string, max: number): { value: string } | { why: string } => {
  if (typeof v !== "string" || v.trim() === "") return { why: `${field} is required` };
  const t = v.trim();
  if (/[\r\n]/.test(t)) return { why: `${field} must be one line` };
  if (t.length > max) return { why: `${field} is over ${max} characters` };
  return { value: t };
};

/** The A06 shape: one question, 2 or 3 options with a consequence each, a recommendation that is one of them. */
export function validateAsk(params: unknown): Parsed {
  const p = (params && typeof params === "object" ? params : {}) as Record<string, unknown>;
  const q = oneLine(p.question, "question", QUESTION_MAX);
  if ("why" in q) return { ok: false, why: q.why };
  if (!Array.isArray(p.options) || p.options.length < MIN_OPTIONS || p.options.length > MAX_OPTIONS) {
    return { ok: false, why: `options must be ${MIN_OPTIONS} or ${MAX_OPTIONS}, each with a label and what happens if chosen` };
  }
  const options: Ask["options"] = [];
  for (const raw of p.options) {
    const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const label = oneLine(o.label, "an option label", LABEL_MAX);
    if ("why" in label) return { ok: false, why: label.why };
    const consequence = oneLine(o.consequence, "an option's consequence", LINE_MAX);
    if ("why" in consequence) return { ok: false, why: consequence.why };
    if (options.some((x) => x.label.toLowerCase() === label.value.toLowerCase())) {
      return { ok: false, why: `the option "${label.value}" is repeated` };
    }
    options.push({ label: label.value, consequence: consequence.value });
  }
  const rec = oneLine(p.recommendation, "recommendation", LABEL_MAX);
  if ("why" in rec) return { ok: false, why: rec.why };
  const recommended = options.findIndex((o) => o.label.toLowerCase() === rec.value.toLowerCase());
  if (recommended < 0) {
    return { ok: false, why: `the recommendation must be the label of one option (${options.map((o) => `"${o.label}"`).join(", ")})` };
  }
  const reason = oneLine(p.reason, "reason", LINE_MAX);
  if ("why" in reason) return { ok: false, why: reason.why };
  return { ok: true, ask: { question: q.value, options, recommended, reason: reason.value, cutoff: p.cutoff === true } };
}

/** What the dialog shows: the title (question and recommendation) and the choices (the last one is `Other`). */
export function renderAsk(ask: Ask): { title: string; choices: string[] } {
  const choices = ask.options.map(
    (o, i) => `${i + 1}. ${o.label} - if chosen: ${o.consequence}${i === ask.recommended ? " (recommended)" : ""}`,
  );
  choices.push(OTHER);
  return { title: `${ask.question}\nRecommended: ${ask.options[ask.recommended].label} - ${ask.reason}`, choices };
}

// ---------------------------------------------------------------- Pi wiring

type Handler = (event: any, ctx: any) => unknown;
export type AskPi = {
  registerTool(tool: any): unknown;
  on(name: string, handler: Handler): unknown;
};

export type AskOptions = {
  /** The typebox schema of the parameters (built in qbit-ask.ts). */
  schema: unknown;
  /** The qbit home, for the event log. */
  home: () => string;
  now?: () => Date;
  env?: Record<string, string | undefined>;
};

const result = (text: string, isError = false) => ({ content: [{ type: "text" as const, text }], details: {}, ...(isError ? { isError: true as const } : {}) });

export function registerAsk(pi: AskPi, opts: AskOptions): void {
  const env = opts.env ?? process.env;
  const now = opts.now ?? (() => new Date());
  let request = 0;
  const perMessage = new Map<string, number>();
  const messagesOf = new Map<string, Set<string>>();

  const log = (ctx: any, outcome: EventOutcome, detail: string) => {
    try {
      writeEvent(opts.home(), {
        v: 1,
        ts: now().toISOString(),
        guard: "A06",
        outcome,
        tool: "qbit_ask",
        project: String(ctx?.cwd ?? ""),
        session: String(ctx?.sessionManager?.getSessionId?.() ?? ""),
        child: env.QBIT_AI_CHILD === "1",
        detail: clip(detail),
        ...(env.QBIT_TRIAL === "1" ? { trial: true as const } : {}),
      });
    } catch {
      // the log never changes a result
    }
  };

  /** The feature (the declared task file, else the request) and the message (the last assistant message of the branch). */
  const where = (ctx: any): { feature: string; message: string } => {
    let branch: readonly unknown[] = [];
    try {
      branch = ctx?.sessionManager?.getBranch?.() ?? [];
    } catch {
      branch = [];
    }
    let feature = `request:${request}`;
    try {
      const file = rebuild(branch).current?.taskFile;
      if (file) feature = `file:${file}`;
    } catch {
      // keep the request
    }
    let message = `request:${request}`;
    for (let i = branch.length - 1; i >= 0; i--) {
      const e = branch[i] as { id?: unknown; message?: { role?: string } };
      if (e?.message?.role === "assistant" && (typeof e.id === "string" || typeof e.id === "number")) {
        message = `message:${String(e.id)}`;
        break;
      }
    }
    return { feature, message };
  };

  /** A refusal text when a cap is over; otherwise counts this call. */
  const count = (ctx: any, cutoff: boolean): { text: string; detail: string } | undefined => {
    const { feature, message } = where(ctx);
    if ((perMessage.get(message) ?? 0) >= MAX_QUESTIONS_PER_MESSAGE) {
      return { text: `Refused: a question message has at most ${MAX_QUESTIONS_PER_MESSAGE} questions. ${OVER_CAP}`, detail: "questions per message" };
    }
    const seen = messagesOf.get(feature) ?? new Set<string>();
    if (!cutoff && !seen.has(message) && seen.size >= MAX_MESSAGES_PER_FEATURE) {
      return { text: `Refused: this feature already had ${MAX_MESSAGES_PER_FEATURE} question messages. ${OVER_CAP}`, detail: "messages per feature" };
    }
    perMessage.set(message, (perMessage.get(message) ?? 0) + 1);
    if (!cutoff) {
      seen.add(message);
      messagesOf.set(feature, seen);
    }
    return undefined;
  };

  pi.on("input", (event) => {
    if (event?.source !== "extension") request += 1;
    return { action: "continue" as const };
  });

  pi.registerTool({
    name: "qbit_ask",
    label: "Ask",
    description: ASK_DESCRIPTION,
    parameters: opts.schema,
    async execute(_id: string, params: unknown, _signal: unknown, _onUpdate: unknown, ctx: any) {
      const parsed = validateAsk(params);
      if (!parsed.ok) {
        log(ctx, "denied", parsed.why);
        return result(`Refused: ${parsed.why}.`, true);
      }
      if (!ctx?.hasUI) {
        log(ctx, "blocked-no-ui", "no interface");
        return result(NO_UI_TEXT, true);
      }
      const over = count(ctx, parsed.ask.cutoff);
      if (over) {
        log(ctx, "denied", over.detail);
        return result(over.text, true);
      }
      const { title, choices } = renderAsk(parsed.ask);
      try {
        const picked = await ctx.ui.select(title, choices);
        const at = typeof picked === "string" ? choices.indexOf(picked) : -1;
        if (at < 0) return result(CLOSED_TEXT);
        if (at < parsed.ask.options.length) return result(`The user chose: "${parsed.ask.options[at].label}" (option ${at + 1}).`);
        const typed = await ctx.ui.input(parsed.ask.question, "your answer");
        const text = typeof typed === "string" ? typed.trim() : "";
        return result(text === "" ? CLOSED_TEXT : `The user answered in their own words: ${text}`);
      } catch (e) {
        return result(`The question could not be shown (${(e as Error)?.message ?? "unexpected failure"}). ${NO_UI_TEXT}`, true);
      }
    },
  });
}
