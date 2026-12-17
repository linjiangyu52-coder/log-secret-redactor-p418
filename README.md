# Concat-Rebuilt @-Hop Email Pass Between Native Key/Card Regexes, Byte-Preserving

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/linjiangyu52-coder/log-secret-redactor-p418/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/linjiangyu52-coder/log-secret-redactor-p418/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for the make.fun competition
[Fastest Log Secret Redactor: Mask PII & Keys](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f).

`main.ts` (Node 22, standard library only) reads the one file in
`/input/<id>.in`, writes `/output/<id>.out`, and replaces, in the
brief's exact order, API keys with `[KEY]`, email addresses with
`[EMAIL]`, and 16-digit card sequences with `[CARD]`, leaving every
other byte untouched.

How it stays fast and byte-exact:

- The log is held as latin1, which maps bytes 0-255 to code points
  0-255, so decode/encode can never alter a non-sensitive byte (CR LF
  ends, non-ASCII text, a missing final line end all survive), and V8
  keeps a one-byte string for the regex engine.
- Keys and cards are native regex replaces with tightened patterns
  (`(?:mfk|[sp]k)_[-\w]{12,}` and an unrolled card pattern).
- The email regex is the bottleneck -- its local-part class backtracks
  over every long word -- so emails are found by hopping from `@` to
  `@` with `indexOf`, expanding over the local part, then searching
  the domain run backwards for the rightmost dot followed by at least
  two letters, which is exactly where the greedy regex lands. The
  pass rebuilds the text by string concatenation.

Verified byte-for-byte against all four public examples in the
competition kit, including the 1.8 MB practice log, and against the
brief's three reference regexes on a randomized fuzz log. Locally it
also accepts stdin for the brief's sample check:

```sh
node main.ts < sample.txt
```
