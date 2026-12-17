import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Concat-rebuilt email pass between two native regex passes.
//
// The text is held as latin1, which maps bytes 0-255 to code points 0-255:
// no non-sensitive byte can change in decode/encode, and V8 keeps a
// one-byte string for the regex engine. Keys and cards are cheap native
// regex replaces. The email pattern is the expensive one (its local-part
// class backtracks over every long word), so emails are found by hopping
// from "@" to "@" with indexOf, expanding over the local part, then
// searching the domain run backwards for the rightmost dot followed by
// at least two letters -- exactly where the greedy regex would land.
// Pass order is the brief's: keys, then emails, then cards, each pass
// seeing the previous pass's replacements.
const KEY = /(?:mfk|[sp]k)_[-\w]{12,}/g;
const CARD = /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g;

const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const ALPHA = new Uint8Array(256);
for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._%+-") {
  LOCAL[c.charCodeAt(0)] = 1;
}
for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-") {
  DOMAIN[c.charCodeAt(0)] = 1;
}
for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz") {
  ALPHA[c.charCodeAt(0)] = 1;
}

function emails(s: string): string {
  const n = s.length;
  let out = "";
  let last = 0;
  let resume = 0;
  let any = false;
  for (let at = s.indexOf("@"); at !== -1; at = s.indexOf("@", at + 1)) {
    if (at < resume) continue;
    let start = at;
    while (start > resume && LOCAL[s.charCodeAt(start - 1)]) start--;
    if (start === at) continue;
    let i = at + 1;
    while (i < n && DOMAIN[s.charCodeAt(i)]) i++;
    let end = -1;
    for (let d = i - 1; d > at + 1; d--) {
      if (s.charCodeAt(d) !== 46) continue; // "."
      let j = d + 1;
      while (j < n && ALPHA[s.charCodeAt(j)]) j++;
      if (j - d >= 3) {
        end = j;
        break;
      }
    }
    if (end === -1) continue;
    out += s.slice(last, start) + "[EMAIL]";
    any = true;
    last = end;
    resume = end;
    at = end - 1;
  }
  return any ? out + s.slice(last) : s;
}

function redact(text: string): string {
  return emails(text.replace(KEY, "[KEY]")).replace(CARD, "[CARD]");
}

let name: string | undefined;
try {
  name = readdirSync("/input")[0];
} catch {
  name = undefined;
}

if (name !== undefined) {
  const input = readFileSync("/input/" + name, "latin1");
  writeFileSync("/output/" + name.replace(/\.in$/, ".out"), redact(input), "latin1");
} else {
  // Local sample check: node main.ts < sample.txt
  const input = readFileSync(0, "latin1");
  writeFileSync(1, redact(input), "latin1");
}
