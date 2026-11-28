// The memory interface (D33, docs/build/memory/01-memory.md section 2). No Pi imports.
// Two methods and one error: qbit-jay implements the same two methods to replace Engram.

export type MemoryType = "preference" | "decision" | "correction";
export const MEMORY_TYPES: readonly MemoryType[] = ["preference", "decision", "correction"];

export type SaveRequest = {
  type: MemoryType;
  /** Topic key: one entry per key. */
  key: string;
  title: string;
  content: string;
  /** Working project name. */
  project: string;
};

export type Found = {
  type: MemoryType;
  key?: string;
  title: string;
  content: string;
  project: string;
  date: string;
};

export interface MemoryStore {
  /** Creates the entry, or replaces the one with the same key. Rejects only with MemoryUnavailable. */
  save(request: SaveRequest): Promise<void>;
  /** Lexical search across every project; any word matches; best first. Rejects only with MemoryUnavailable. */
  search(query: { text: string; type?: MemoryType; limit: number }): Promise<Found[]>;
}

/** The store cannot be used right now (binary missing, timeout, failure). Memory is off for that call. */
export class MemoryUnavailable extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "MemoryUnavailable";
  }
}
