# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Vins1206/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Vins1206/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty above: find the ten most frequent lowercase
words in the input text (ties broken lexicographically) as fast as possible
in Node.js, standard library only.

## How it works

- `main.ts` is a one-line shim importing `main.mjs`, so Node runs plain
  JavaScript without a TypeScript transform of the solver.
- The input buffer is scanned once with inner whitespace/letter loops.
- Letters pack 5 bits each (values 1..26): the first six into one int32,
  the next six into another, so every word of at most 12 letters is
  identified exactly by that pair - counting is never hash-only.
- Words of at most 3 letters count in a direct-indexed typed array;
  4-12 letter words count in a custom open-addressing hash table on typed
  arrays; longer words count in an exact table verified by native byte
  comparison against the stored representative.
- The 10th-place count threshold comes from sorting the exact count
  distribution; only candidates at or above it are decoded and sorted.

## How to run

The grader runs `node main.ts`; the program reads the only file in
`/input/` and writes the answer to the matching file in `/output/`,
one `word count` line per word, highest count first.
