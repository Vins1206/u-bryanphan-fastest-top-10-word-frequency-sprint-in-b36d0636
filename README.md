# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Vins1206/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Vins1206/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty
[u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636):
find the ten most frequent lowercase ASCII words in a text, ordered by
count descending then word ascending, in the least CPU time.

## Approach

`main.ts` (the graded entrypoint) imports `main.mjs`, which:

- reads `/input/<id>.in` and writes `/output/<id>.out`
  (`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` override the directories;
  file arguments or stdin/stdout are supported for local checks),
- counts words of up to 4 letters in lazily allocated direct-address
  arrays keyed by a base-27 code,
- counts longer words in an open-addressing hash table whose hash is
  accumulated during the single scan, always verifying the full word by
  string equality before incrementing, so hash collisions never merge
  distinct words,
- falls back to a native split + `Map` count for texts of very long words,
  where per-character scanning stops paying off,
- selects the best ten by insertion (count descending, word ascending),
  so ties at the 10th place are resolved exactly.

Node.js standard library only.
