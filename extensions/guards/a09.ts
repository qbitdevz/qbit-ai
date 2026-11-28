// A09, notices marked as the harness (docs/build/wave3/01-wave3.md section 5). Pure; no Pi imports.
// One prefix for every notice the guards append or send, so the user's words and the harness's are never mixed (R42).

export const NOTICE_PREFIX = "[qbit-ai harness notice - not from the user]";

export const isMarked = (text: string): boolean => text.startsWith(NOTICE_PREFIX);

/** The text with the prefix at its start. Idempotent; a leading `Notice: ` (the wave 1 head) is replaced by it. */
export function mark(text: string): string {
  if (isMarked(text)) return text;
  return `${NOTICE_PREFIX} ${text.replace(/^Notice:\s*/, "")}`;
}
