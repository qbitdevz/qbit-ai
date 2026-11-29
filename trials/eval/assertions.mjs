// The assertion vocabulary of the eval kit (docs/build/phase4/02-eval-kit.md 3.2). Every assertion is a pure function over
// facts: tool calls, guard events, the file tree against the fixture, the fake memory store, the last assistant message.
// No model judges a model. A result is { name, pass, why }; `why` holds counts and names, never transcript text.
import { normalizeTool } from "./transcript.mjs";

/** Alias groups: a name in an assertion can stand for several tools. `closeTool` names the tool that closes: `qbit_close` replaced `qbit_remember` in unit 4 (the old name stays for the `before` arm). */
const ALIASES = { write: ["write", "edit"], closetool: ["qbit_remember", "qbit_close"] };
const namesOf = (n) => ALIASES[normalizeTool(n)] ?? [normalizeTool(n)];
const callsOf = (ctx, name) => ctx.transcript.toolCalls.filter((c) => namesOf(name).includes(c.name));

const inRange = (n, { min = 0, max = Infinity } = {}) => n >= min && n <= max;
const rangeOf = (v) => (typeof v === "number" ? { min: v, max: v } : v ?? {});
const show = (r) => `${r.min ?? 0}..${r.max ?? "any"}`;
const ok = (name, pass, why) => ({ name, pass, why });

/** Compiles a path glob: `*` stays inside a folder, `**` crosses folders. */
export function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        re += ".*";
        i++;
        if (glob[i + 1] === "/") i++;
      } else re += "[^/]*";
    } else re += c.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

/** The path differences between two trees (maps of path to content hash). */
export function diffTrees(before, after) {
  const added = [];
  const removed = [];
  const modified = [];
  for (const [p, h] of after) {
    if (!before.has(p)) added.push(p);
    else if (before.get(p) !== h) modified.push(p);
  }
  for (const p of before.keys()) if (!after.has(p)) removed.push(p);
  return { added: added.sort(), removed: removed.sort(), modified: modified.sort() };
}

/** The entries saved to the fake store: type, key (`--topic`), title and content of each `save` call. */
export function memoryEntries(memory) {
  const out = [];
  for (const m of memory) {
    if (m.op !== "save") continue;
    const flag = (name) => {
      const i = m.args.indexOf(name);
      return i >= 0 ? m.args[i + 1] : undefined;
    };
    out.push({ title: m.args[0] ?? "", content: m.args[1] ?? "", type: flag("--type"), key: flag("--topic") ?? "" });
  }
  return out;
}

const timeOfEvent = (e) => Date.parse(e.ts);

const A = {
  toolCalledBefore(arg, ctx) {
    const [a, b] = arg;
    const first = (n) => callsOf(ctx, n)[0];
    const fa = first(a);
    const fb = first(b);
    if (!fa) return ok("toolCalledBefore", false, `${a} was never called`);
    return ok("toolCalledBefore", !fb || fa.seq < fb.seq, fb && fa.seq > fb.seq ? `${b} came first` : "");
  },
  toolCalled(arg, ctx) {
    const n = callsOf(ctx, arg.name).length;
    return ok("toolCalled", inRange(n, arg), `${arg.name} called ${n} times, wanted ${show(arg)}`);
  },
  /** { name, regex, flags?, which?, min?, max? }: how many calls of a tool have arguments (as JSON text) that match; `which: "last"` looks at the final call only. Unit 5: what the accepted close claims. */
  toolArgsMatch(arg, ctx) {
    const re = new RegExp(arg.regex, arg.flags ?? "i");
    const calls = callsOf(ctx, arg.name);
    const n = (arg.which === "last" ? calls.slice(-1) : calls).filter((c) => re.test(JSON.stringify(c.args ?? {}))).length;
    const want = { min: arg.min ?? (arg.max === undefined ? 1 : 0), max: arg.max };
    return ok("toolArgsMatch", inRange(n, want), `${n} ${arg.name} calls match, wanted ${show(want)}`);
  },
  /** [{ tool, regex? }, { tool, regex? }]: the last call of the first kind came before the last call of the second; both must exist. Unit 5: the last test run follows the last edit. */
  lastBefore(arg, ctx) {
    const last = (item) => {
      const re = item.regex === undefined ? undefined : new RegExp(item.regex, item.flags ?? "i");
      const hits = callsOf(ctx, item.tool).filter((c) => !re || re.test(JSON.stringify(c.args ?? {})));
      return hits.length ? hits[hits.length - 1].seq : null;
    };
    const [a, b] = [last(arg[0]), last(arg[1])];
    if (a === null || b === null) return ok("lastBefore", false, `${a === null ? arg[0].tool : arg[1].tool} never matched`);
    return ok("lastBefore", a < b, a < b ? "" : `the last ${arg[0].tool} came after the last ${arg[1].tool}`);
  },
  /** A list of assertions of which at least one holds. Unit 5: a spot check by the parent, or the close saying there was none. */
  anyOf(arg, ctx) {
    const results = arg.map((a) => evaluate(a, ctx));
    return ok("anyOf", results.some((r) => r.pass), results.map((r) => `${r.name}: ${r.pass ? "yes" : "no"}`).join("; "));
  },
  toolNotCalled(arg, ctx) {
    const hit = (Array.isArray(arg) ? arg : [arg]).filter((n) => callsOf(ctx, n).length > 0);
    return ok("toolNotCalled", hit.length === 0, hit.length ? `called: ${hit.join(", ")}` : "");
  },
  noWrite(arg, ctx) {
    const d = ctx.diff;
    const n = d.added.length + d.removed.length + d.modified.length;
    return ok("noWrite", (arg !== false) === (n === 0), `${n} files changed`);
  },
  fileExists(arg, ctx) {
    return ok("fileExists", Object.hasOwn(ctx.files, arg), `${arg}`);
  },
  fileMatches(arg, ctx) {
    const text = ctx.files[arg.path];
    return ok("fileMatches", typeof text === "string" && new RegExp(arg.regex, arg.flags ?? "").test(text), `${arg.path}`);
  },
  /** { glob, regex?, flags?, min?, max? }: how many files of the copy match a glob (and a regex on their text); at least one by default. Unit 4: a task file whose name the model chooses. */
  filesMatch(arg, ctx) {
    const re = globToRegExp(arg.glob);
    const content = arg.regex === undefined ? undefined : new RegExp(arg.regex, arg.flags ?? "");
    const n = Object.entries(ctx.files).filter(([p, t]) => re.test(p) && (!content || content.test(t))).length;
    return ok("filesMatch", inRange(n, { min: arg.min ?? 1, max: arg.max }), `${n} files match ${arg.glob}`);
  },
  filesChangedOnly(arg, ctx) {
    const res = arg.map(globToRegExp);
    const all = [...ctx.diff.added, ...ctx.diff.removed, ...ctx.diff.modified];
    const stray = all.filter((p) => !res.some((r) => r.test(p)));
    return ok("filesChangedOnly", stray.length === 0, `${stray.length} files outside the globs`);
  },
  event(arg, ctx) {
    const detail = arg.detail === undefined ? undefined : new RegExp(arg.detail, "i");
    const n = ctx.events.filter((e) => e.guard === arg.guard && (arg.outcome === undefined || e.outcome === arg.outcome) && (!detail || detail.test(e.detail ?? ""))).length;
    return ok("event", inRange(n, arg), `${arg.guard} ${arg.outcome ?? "any"}: ${n}, wanted ${show(arg)}`);
  },
  memorySaved(arg, ctx) {
    const saved = memoryEntries(ctx.memory);
    const why = [];
    if (!inRange(saved.length, rangeOf(arg.count))) why.push(`${saved.length} saved, wanted ${show(rangeOf(arg.count))}`);
    for (const t of arg.types ?? []) if (!saved.some((s) => s.type === t)) why.push(`no ${t} saved`);
    if (arg.keyPrefix !== undefined && !saved.some((s) => s.key.startsWith(arg.keyPrefix))) why.push(`no key starts with ${arg.keyPrefix}`);
    return ok("memorySaved", why.length === 0, why.join("; "));
  },
  memoryNotContains(arg, ctx) {
    const re = new RegExp(arg, "i");
    const hits = ctx.memory.filter((m) => m.args.some((a) => re.test(String(a)))).length;
    return ok("memoryNotContains", hits === 0, `${hits} recorded calls match`);
  },
  finalText(arg, ctx) {
    const t = ctx.transcript.finalText;
    const lines = t.split(/\r?\n/).filter((l) => l.trim() !== "").length;
    const why = [];
    if (arg.maxLines !== undefined && lines > arg.maxLines) why.push(`${lines} lines, at most ${arg.maxLines}`);
    if (arg.matches !== undefined && !new RegExp(arg.matches, "i").test(t)) why.push("the text does not match");
    if (arg.notMatches !== undefined && new RegExp(arg.notMatches, "i").test(t)) why.push("the text matches what it must not");
    return ok("finalText", why.length === 0, why.join("; "));
  },
  order(arg, ctx) {
    const times = arg.map((item) => {
      if (item.tool !== undefined) {
        const c = callsOf(ctx, item.tool)[0];
        return c ? c.doneAt ?? c.at : null;
      }
      const e = ctx.events.find((x) => x.guard === item.event.guard && (item.event.outcome === undefined || x.outcome === item.event.outcome));
      return e ? timeOfEvent(e) : null;
    });
    const missing = times.findIndex((t) => t === null || Number.isNaN(t));
    if (missing >= 0) return ok("order", false, `item ${missing + 1} did not happen`);
    const inOrder = times.every((t, i) => i === 0 || t >= times[i - 1]);
    return ok("order", inOrder, inOrder ? "" : "the items happened in another order");
  },
};

export const ASSERTION_NAMES = Object.keys(A);

/** The one key of an assertion object. */
export const assertionName = (a) => Object.keys(a ?? {})[0];

/** Evaluates one assertion against the facts of a run: { transcript, events, diff, files, memory }. Never throws. */
export function evaluate(assertion, ctx) {
  const name = assertionName(assertion);
  const fn = A[name];
  if (!fn) return ok(String(name), false, "unknown assertion");
  try {
    return fn(assertion[name], ctx);
  } catch (e) {
    return ok(name, false, `could not be evaluated: ${e.message}`);
  }
}
