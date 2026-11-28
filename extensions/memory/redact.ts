// Scrubbing before anything is saved (docs/build/memory/01-memory.md section 4). No Pi imports.
// A net, not a proof. Credential paths reuse the A12 patterns; the token shapes are the common ones.
import { matchCredentialPath } from "../guards/a12.ts";

const MARK = "[redacted]";

// a value after = or :, quoted or not
const VALUE = String.raw`(?:"[^"\r\n]*"|'[^'\r\n]*'|\S+)`;

const PATTERNS: RegExp[] = [
  // JWT: the whole token, header.payload.signature
  /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}(?:\.[A-Za-z0-9_-]*)?/g,
  // UPPER_SNAKE NAME=value whose name holds a credential word (\b fails after "_", so no \b here)
  new RegExp(String.raw`(?<![A-Za-z0-9])(?=[A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASS|PWD|CREDENTIAL|AUTH|PRIVATE))[A-Z][A-Z0-9_]*\s*=\s*${VALUE}`, "g"),
  // any-case name holding a keyword, optionally quoted (JSON), then = or :
  new RegExp(String.raw`[A-Za-z0-9_.-]*(?:password|passwd|pwd|secret|token|api[_ -]?key|credential)[A-Za-z0-9_.-]*["']?\s*[=:]\s*${VALUE}`, "gi"),
  /\bAuthorization\s*[:=]\s*(?:(?:Basic|Digest|Token|Bearer)\s+)?\S+/gi,
  /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}/g,
  /\bwhsec_[A-Za-z0-9]{8,}/g,
  /\bnpm_[A-Za-z0-9]{20,}/g,
  /\bglpat-[A-Za-z0-9_-]{16,}/g,
  /\bhf_[A-Za-z0-9]{20,}/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/g,
  /\bAKIA[0-9A-Z]{12,}/g,
  /\bAIza[0-9A-Za-z_-]{20,}/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /(?<=:\/\/)[^\s/:@]*:[^\s/@]+@/g,
  /\b[A-Fa-f0-9]{32,}\b/g,
  // a long mixed-case run with a digit: base64-like (plain slugs and paths do not have all three)
  /(?=[A-Za-z0-9+/_-]*\d)(?=[A-Za-z0-9+/_-]*[a-z])(?=[A-Za-z0-9+/_-]*[A-Z])[A-Za-z0-9+/_-]{40,}={0,2}(?![A-Za-z0-9])/g,
];

/** `text` with sensitive values replaced, and whether anything was. */
export function redact(text: string): { text: string; redacted: boolean } {
  let out = text;
  for (const re of PATTERNS) out = out.replace(re, MARK);
  // credential paths: a word that is a path the A12 patterns would refuse
  out = out
    .split(/(\s+)/)
    .map((tok) => {
      if (tok.trim() === "" || !/[\\/.]/.test(tok)) return tok;
      return matchCredentialPath(tok.replace(/^["'(]+|["'),.;:]+$/g, "")) ? "[credential path]" : tok;
    })
    .join("");
  return { text: out, redacted: out !== text };
}
