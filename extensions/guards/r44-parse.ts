// R44 command reading (docs/build/wave1/02-shell-guard.md section 2). Pure; no Pi imports.
//
// Ported from gentle-pi 5.0.0 (D36), lib/destructive-command-guard.ts: `tokenize`, `blankHeredocs`,
// `headCursor` with its wrapper tables and reserved words, `backtickBodies`, and the shell, `eval` and
// `find -exec` recursion of `recognizeDestructiveCommands`.
// Copyright (c) 2025 Mario Zechner. MIT License.
//
// Differences from the source (the specification wins):
//   - The result is a list of simple commands (text, name, arguments), not destruction matches; the
//     rules that classify them live in r44.ts.
//   - `$( )` bodies are also read inside double quotes (the source relied on parentheses being
//     separators, which a quoted body is not).
//   - `time` is a wrapper (section 2); `exec`, `timeout` and `xargs` stay from the source.
//   - Not ported: the data-argument masking (`dataArgumentRanges`, `maskDataSubstitutions`), which
//     served gentle-pi's lexical waiver, and `removalTargets`, which served its temp-scratch waiver.

type Token = { value: string; raw: string; operator: boolean; index: number };

export type Simple = {
  /** The simple command as written, from its first word (reserved words skipped). */
  text: string;
  /** Executable base name after wrappers, lower-cased. */
  name: string;
  /** Arguments after the executable, quotes removed. */
  args: string[];
  /** Text of the previous segment when this one is piped from `echo` or `printf`. */
  piped?: string;
  /** Body of a heredoc started on this line. */
  heredoc?: string;
};

const MAX_DEPTH = 4;
const separators = new Set([";", "&&", "||", "|", "&", "\n", "(", ")"]);

/** Literal, named heredocs are data, not executable shell segments; offsets are preserved. */
function blankHeredocs(command: string): string {
  return command.replace(/<<-?\s*(['"]?)([A-Za-z_]\w*)\1[^\n]*\n[\s\S]*?\n\2(?=\n|$)/g, (raw) => {
    const headerLength = raw.indexOf("\n") + 1;
    return raw.slice(0, headerLength) + " ".repeat(raw.length - headerLength);
  });
}

/** Keeps quoted arguments intact so harmless prose is never treated as a command. */
function tokenize(command: string): Token[] {
  const tokens: Token[] = [];
  const text = blankHeredocs(command);
  const pattern = /(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|\\$|[^\s;&|()'"\\])+|&&|\|\||[;&|()\n]/g;
  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const value = raw.replace(
      /"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g,
      (_raw, double: string | undefined, single: string | undefined, escaped: string | undefined) => {
        if (double !== undefined) return double.replace(/\\(["\\$`\n])/g, (_e, c: string) => (c === "\n" ? "" : c));
        return single ?? escaped ?? "";
      },
    );
    tokens.push({ value, raw, operator: separators.has(raw), index: match.index });
  }
  return tokens;
}

const executable = (value: string) => value.split("/").at(-1) ?? value;

const WRAPPER_VALUE_OPTIONS: Record<string, readonly string[]> = {
  env: ["-u", "--unset", "-C", "--chdir"],
  sudo: ["-u", "-g", "-h", "-p", "-C", "-D", "--user", "--group", "--host", "--prompt", "--chdir"],
  timeout: ["-s", "--signal", "-k", "--kill-after"],
  xargs: ["-n", "-I", "-P", "--max-args", "--replace", "--max-procs"],
};
const WRAPPERS = ["env", "sudo", "command", "exec", "nohup", "time", "timeout", "xargs"];
// Unquoted reserved words that open a compound body or a condition are followed by a command.
const RESERVED_WORDS = new Set(["then", "else", "elif", "do", "{", "!", "if", "while", "until"]);

/** Index after the reserved words, and index of the executable after assignments and wrappers. */
function headCursor(segment: readonly Token[]): { first: number; cursor: number } {
  let cursor = 0;
  while (cursor < segment.length && segment[cursor].raw === segment[cursor].value && RESERVED_WORDS.has(segment[cursor].value)) cursor++;
  const first = cursor;
  while (cursor < segment.length) {
    const value = segment[cursor].value;
    if (/^[A-Za-z_][A-Za-z_0-9]*=/.test(value)) {
      cursor++;
      continue;
    }
    const name = executable(value);
    if (!WRAPPERS.includes(name)) break;
    cursor++;
    while (cursor < segment.length && segment[cursor].value.startsWith("-")) {
      const flag = segment[cursor++].value;
      if (flag === "--") break;
      if (WRAPPER_VALUE_OPTIONS[name]?.includes(flag)) cursor++;
    }
    if (name === "timeout") cursor++;
  }
  return { first, cursor };
}

/** Bodies of backtick substitutions outside single quotes, with the escapes backticks remove. */
function backtickBodies(command: string): string[] {
  const bodies: string[] = [];
  const text = blankHeredocs(command);
  let quote: "'" | '"' | undefined;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote === "'") {
      if (char === "'") quote = undefined;
    } else if (char === "\\") {
      index++;
    } else if (char === "'" && quote === undefined) {
      quote = "'";
    } else if (char === '"') {
      quote = quote === '"' ? undefined : '"';
    } else if (char === "`") {
      let end = index + 1;
      while (end < text.length && text[end] !== "`") end += text[end] === "\\" ? 2 : 1;
      if (end >= text.length) break;
      bodies.push(text.slice(index + 1, end).replace(/\\([\\$`])/g, "$1"));
      index = end;
    }
  }
  return bodies;
}

/** Bodies of `$( )` substitutions outside single quotes, parentheses balanced; also inside double quotes. */
function dollarBodies(command: string): string[] {
  const bodies: string[] = [];
  const text = blankHeredocs(command);
  let quote: "'" | '"' | undefined;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote === "'") {
      if (char === "'") quote = undefined;
    } else if (char === "\\") {
      index++;
    } else if (char === "'" && quote === undefined) {
      quote = "'";
    } else if (char === '"') {
      quote = quote === '"' ? undefined : '"';
    } else if (char === "$" && text[index + 1] === "(" && text[index + 2] !== "(") {
      let depth = 1;
      let end = index + 2;
      while (end < text.length && depth > 0) {
        if (text[end] === "(") depth++;
        else if (text[end] === ")") depth--;
        end++;
      }
      if (depth > 0) break;
      bodies.push(text.slice(index + 2, end - 1));
    }
  }
  return bodies;
}

/** The simple commands of a command line, nested bodies included down to four levels. */
export function simpleCommands(command: string, depth = 0): Simple[] {
  if (depth > MAX_DEPTH) return [];
  const tokens = tokenize(command);
  const out: Simple[] = [];
  let previous: Token[] = [];
  let previousSeparator = "";
  let start = 0;
  for (let end = 0; end <= tokens.length; end++) {
    if (end < tokens.length && !tokens[end].operator) continue;
    const segment = tokens.slice(start, end);
    const { first, cursor } = headCursor(segment);
    const head = segment[cursor];
    if (head !== undefined) {
      const name = executable(head.value).toLowerCase();
      const args = segment.slice(cursor + 1).map((t) => t.value);
      const last = segment[segment.length - 1];
      const simple: Simple = { text: command.slice(segment[first].index, last.index + last.raw.length).trim(), name, args };
      if (previousSeparator === "|" && ["echo", "printf"].includes(executable(previous[0]?.value ?? ""))) {
        simple.piped = previous.slice(1).map((t) => t.value).join(" ").replace(/^%s\s*/, "");
      }
      const heredoc = command.slice(head.index).match(/^[^\n]*<<-?\s*(['"]?)([A-Za-z_]\w*)\1[^\n]*\n([\s\S]*?)\n\2(?=\n|$)/);
      if (heredoc) simple.heredoc = heredoc[3];
      out.push(simple);
      if (["sh", "bash", "zsh", "dash"].includes(name)) {
        const flag = args.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
        if (flag >= 0 && args[flag + 1]) out.push(...simpleCommands(args[flag + 1], depth + 1));
      }
      if (name === "eval") {
        const payload = (args[0] === "--" ? args.slice(1) : args).join(" ");
        out.push(...simpleCommands(payload, depth + 1));
      }
      if (name === "find") {
        for (let i = 0; i < args.length; i++) {
          if (!["-exec", "-execdir"].includes(args[i])) continue;
          const invocation = segment.slice(cursor + i + 2);
          const stop = invocation.findIndex((t) => t.value === ";" || t.value === "+");
          const nested = (stop < 0 ? invocation : invocation.slice(0, stop)).map((t) => t.raw).join(" ");
          out.push(...simpleCommands(nested, depth + 1));
          if (stop < 0) break;
          i += stop + 1;
        }
      }
    }
    previous = segment;
    previousSeparator = tokens[end]?.value ?? "";
    start = end + 1;
  }
  for (const body of [...backtickBodies(command), ...dollarBodies(command)]) out.push(...simpleCommands(body, depth + 1));
  // The same text found twice (an unquoted `$( )` is also split by its parentheses) counts once.
  const seen = new Set<string>();
  return out.filter((s) => (seen.has(s.text) ? false : (seen.add(s.text), true)));
}
