// The guard registry. Order (00-foundation.md section 2): F0, A12, R44, A15, A14, A04.
// F0 is built in (f0.ts) and always runs first. Pieces 1 to 5 add their guard here, in this order.
import type { GuardDef } from "./types.ts";
import { A12 } from "./a12.ts";
import { a15 } from "./a15.ts";
import { A14 } from "./a14.ts";

export const GUARDS: readonly GuardDef[] = [A12, a15, A14];
