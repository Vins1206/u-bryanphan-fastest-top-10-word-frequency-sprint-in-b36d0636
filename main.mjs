// Fastest Top-10 Word Frequency Sprint in Node.
//
// Strategy: one pass over the latin1 text. Words of up to 3 letters and
// words of exactly 4 letters are counted in direct-address arrays keyed by
// a base-27 code (allocated lazily, so texts without such words never pay
// for them). Longer words go into an open-addressing hash table whose hash
// is accumulated while scanning; a stored word is always verified by full
// string equality before its count is incremented, so hash collisions
// (including the classic 32-bit hash families) can never merge two words.
// The best ten are then selected by insertion, ordered by count descending
// and word ascending, which handles ties at the 10th place exactly.
//
// I/O: grading mounts one /input/<id>.in and expects /output/<id>.out
// (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the directories, as in
// grade-local's process driver). With file arguments they are used as
// input/output paths; with neither, stdin -> stdout (the public sample).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

let inputPath = null;
let outputPath = null;
if (process.argv.length > 2) {
  inputPath = process.argv[2];
  if (process.argv.length > 3) outputPath = process.argv[3];
} else {
  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  let files = null;
  try { files = readdirSync(inDir); } catch { files = null; }
  if (files !== null && files.length > 0) {
    let name = files[0];
    for (let k = 0; k < files.length; k++) {
      if (files[k].endsWith('.in')) { name = files[k]; break; }
    }
    inputPath = inDir + '/' + name;
    outputPath = outDir + '/' + (name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out');
  }
}
const s = inputPath === null ? readFileSync(0, 'latin1') : readFileSync(inputPath, 'latin1');

// Texts of very long words (a 16 KiB sample holding under 512 words means
// an average word over 32 letters) are counted faster by the native split
// and Map than by scanning every character in JS, so they take that path.
// Everything else takes the scan below.
if (s.length > 1048576 && s.slice(0, 16384).split(/[^a-z]+/).length < 512) {
  const parts = s.split(/[^a-z]+/);
  const m = new Map(); const words = []; const counts = [];
  for (let k = 0; k < parts.length; k++) {
    const w = parts[k]; if (!w) continue;
    const idx = m.get(w);
    if (idx === undefined) { m.set(w, words.length); words.push(w); counts.push(1); } else counts[idx]++;
  }
  const tw = [], tc = [];
  for (let k = 0; k < words.length; k++) {
    const c = counts[k], w = words[k]; let j = tw.length;
    if (j === 10) { const lc = tc[9]; if (c < lc || (c === lc && w > tw[9])) continue; j = 9; }
    while (j > 0) { const pc = tc[j - 1]; if (pc > c || (pc === c && tw[j - 1] < w)) break; tw[j] = tw[j - 1]; tc[j] = pc; j--; }
    tw[j] = w; tc[j] = c;
  }
  let out = ''; for (let k = 0; k < tw.length; k++) out += tw[k] + ' ' + tc[k] + '\n';
  writeFileSync(outputPath === null ? 1 : outputPath, out);
} else {
let sc = null; const sCodes = [];
let sc4 = null; const sCodes4 = [];
let cap = 65536, mask = cap - 1, size = 0;
let tWord = null, tCount = null, tHash = null;
let slots = new Int32Array(cap); let slotN = 0;
const n = s.length; let i = 0;
while (i < n) {
  let c = s.charCodeAt(i);
  while (c < 97 || c > 122) { i++; if (i >= n) break; c = s.charCodeAt(i); }
  if (i >= n) break;
  const start = i; let code = 0, h = 0;
  while (c >= 97 && c <= 122) { code = (code * 27 + (c - 96)) | 0; h = (Math.imul(h, 37) + c) | 0; i++; if (i >= n) break; c = s.charCodeAt(i); }
  const len = i - start;
  if (len <= 3) { if (sc === null) sc = new Int32Array(19683); if (sc[code] === 0) sCodes.push(code); sc[code]++; continue; }
  if (len === 4) { if (sc4 === null) sc4 = new Int32Array(531441); if (sc4[code] === 0) sCodes4.push(code); sc4[code]++; continue; }
  if (tWord === null) { tWord = new Array(cap); tCount = new Int32Array(cap); tHash = new Int32Array(cap); }
  else if (size * 10 > cap * 7) {
    const oW = tWord, oC = tCount, oH = tHash; const oCap = cap; cap *= 2; mask = cap - 1;
    tWord = new Array(cap); tCount = new Int32Array(cap); tHash = new Int32Array(cap); slots = new Int32Array(cap); slotN = 0;
    for (let k = 0; k < oCap; k++) { if (oW[k] === undefined) continue; let p = oH[k] & mask; while (tWord[p] !== undefined) p = (p + 1) & mask; tWord[p] = oW[k]; tCount[p] = oC[k]; tHash[p] = oH[k]; slots[slotN++] = p; }
  }
  let p = h & mask;
  while (true) {
    const tw = tWord[p];
    if (tw === undefined) { tWord[p] = s.slice(start, i); tCount[p] = 1; tHash[p] = h; size++; slots[slotN++] = p; break; }
    if (tHash[p] === h && tw.length === len && tw === s.slice(start, i)) { tCount[p]++; break; }
    p = (p + 1) & mask;
  }
}
const tw10 = [], tc10 = [];
for (let k = 0; k < slotN; k++) {
  const p = slots[k]; const c = tCount[p], w = tWord[p]; let j = tw10.length;
  if (j === 10) { const lc = tc10[9]; if (c < lc || (c === lc && w > tw10[9])) continue; j = 9; }
  while (j > 0) { const pc = tc10[j - 1]; if (pc > c || (pc === c && tw10[j - 1] < w)) break; tw10[j] = tw10[j - 1]; tc10[j] = pc; j--; }
  tw10[j] = w; tc10[j] = c;
}
for (let k = 0; k < sCodes.length; k++) {
  const code = sCodes[k]; const c = sc[code];
  if (tw10.length === 10 && c < tc10[9]) continue;
  let w = ''; let cc = code; while (cc > 0) { w = String.fromCharCode(96 + (cc % 27)) + w; cc = Math.floor(cc / 27); }
  let j = tw10.length;
  if (j === 10) { if (c === tc10[9] && w > tw10[9]) continue; j = 9; }
  while (j > 0) { const pc = tc10[j - 1]; if (pc > c || (pc === c && tw10[j - 1] < w)) break; tw10[j] = tw10[j - 1]; tc10[j] = pc; j--; }
  tw10[j] = w; tc10[j] = c;
}
for (let k = 0; k < sCodes4.length; k++) {
  const code = sCodes4[k]; const c = sc4[code];
  if (tw10.length === 10 && c < tc10[9]) continue;
  let w = ''; let cc = code; while (cc > 0) { w = String.fromCharCode(96 + (cc % 27)) + w; cc = Math.floor(cc / 27); }
  let j = tw10.length;
  if (j === 10) { if (c === tc10[9] && w > tw10[9]) continue; j = 9; }
  while (j > 0) { const pc = tc10[j - 1]; if (pc > c || (pc === c && tw10[j - 1] < w)) break; tw10[j] = tw10[j - 1]; tc10[j] = pc; j--; }
  tw10[j] = w; tc10[j] = c;
}
let out = ''; for (let k = 0; k < tw10.length; k++) out += tw10[k] + ' ' + tc10[k] + '\n';
writeFileSync(outputPath === null ? 1 : outputPath, out);
}
