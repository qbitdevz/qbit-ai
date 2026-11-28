// The guard registry. Order (00-foundation.md section 2): F0, A12, R44, A15, A14, R21 (wave 3, 01-wave3.md), A04; wave 2 (docs/build/delegation/02-wave2-guards.md): R09, R15, A08.
// F0 is built in (f0.ts) and always runs first. R44-hard holds the hard denies, which no setting
// switches off (D35); R44 repeats them, so with R44 on the first denial comes from R44-hard.
import type { GuardDef } from "./types.ts";
import { A12 } from "./a12.ts";
import { R44, R44_HARD } from "./r44.ts";
import { a15 } from "./a15.ts";
import { A14 } from "./a14.ts";
import { R21 } from "./r21.ts";
import { A04 } from "./a04.ts";
import { A08, R09, R15 } from "./delegation.ts";

export const GUARDS: readonly GuardDef[] = [A12, R44_HARD, R44, a15, A14, R21, A04, R09, R15, A08];
