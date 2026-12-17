import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const name = readdirSync('/input')[0];
const buf = readFileSync('/input/' + name);
const u8 = new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
const n = u8.length;

// Words are lowercase a-z. Pack 5 bits per letter (values 1..26): the first
// six letters into `a`, the next six into `b`. A word of at most 12 letters
// is then identified exactly by the pair (a, b) - no hash-only counting.
const shortCounts = new Int32Array(32768); // len <= 3: a < 32^3, direct index
const shortList = [];
let cap = 16384;
while (cap < n / 32 && cap < 524288) cap <<= 1;
let mask = cap - 1;
let shift = 32 - Math.log2(cap);
let ka = new Int32Array(cap);
let kb = new Int32Array(cap);
let counts = new Int32Array(cap);
let slotList = new Int32Array((cap >> 1) + 16);
let used = 0;
let longTab = null; // len > 12: exact table, verified by native byte compare

let i = 0;
while (i < n) {
  while (i < n && u8[i] < 97) i++;
  if (i >= n) break;
  const start = i;
  let a = 0;
  let b = 0;
  let c;
  let k = 0;
  while (k < 6 && i < n && (c = u8[i]) >= 97) { a = (a << 5) | (c - 96); i++; k++; }
  if (k === 6) {
    k = 0;
    while (k < 6 && i < n && (c = u8[i]) >= 97) { b = (b << 5) | (c - 96); i++; k++; }
    if (k === 6) while (i < n && u8[i] >= 97) i++;
  }
  const len = i - start;
  if (len <= 3) {
    if (shortCounts[a] === 0) shortList.push(a);
    shortCounts[a]++;
  } else if (len <= 12) {
    let idx = (Math.imul(a, 2654435761) ^ Math.imul(b, 40503)) >>> shift;
    while (true) {
      if (ka[idx] === a && kb[idx] === b) {
        counts[idx]++;
        break;
      }
      if (ka[idx] === 0) {
        ka[idx] = a;
        kb[idx] = b;
        counts[idx] = 1;
        slotList[used++] = idx;
        if (used * 2 > cap) {
          // Grow: rehash into a table twice the size.
          const oldKa = ka;
          const oldKb = kb;
          const oldCounts = counts;
          const oldSlots = slotList;
          cap <<= 1;
          mask = cap - 1;
          shift = 32 - Math.log2(cap);
          ka = new Int32Array(cap);
          kb = new Int32Array(cap);
          counts = new Int32Array(cap);
          slotList = new Int32Array((cap >> 1) + 16);
          for (let s = 0; s < used; s++) {
            const o = oldSlots[s];
            const oa = oldKa[o];
            const ob = oldKb[o];
            let j = (Math.imul(oa, 2654435761) ^ Math.imul(ob, 40503)) >>> shift;
            while (ka[j] !== 0) j = (j + 1) & mask;
            ka[j] = oa;
            kb[j] = ob;
            counts[j] = oldCounts[o];
            slotList[s] = j;
          }
        }
        break;
      }
      idx = (idx + 1) & mask;
    }
  } else {
    if (longTab === null) {
      longTab = { cap: 1024, a: new Int32Array(1024), b: new Int32Array(1024),
        len: new Int32Array(1024), off: new Int32Array(1024),
        cnt: new Int32Array(1024), slots: [], used: 0 };
    }
    const T = longTab;
    if (T.used * 2 > T.cap) {
      const old = T;
      const cap2 = T.cap << 1;
      longTab = { cap: cap2, a: new Int32Array(cap2), b: new Int32Array(cap2),
        len: new Int32Array(cap2), off: new Int32Array(cap2),
        cnt: new Int32Array(cap2), slots: [], used: old.used };
      for (const o of old.slots) {
        let j = (Math.imul(old.a[o], 2654435761) ^ Math.imul(old.b[o], 40503) ^ old.len[o]) & (cap2 - 1);
        while (longTab.a[j] !== 0) j = (j + 1) & (cap2 - 1);
        longTab.a[j] = old.a[o]; longTab.b[j] = old.b[o];
        longTab.len[j] = old.len[o]; longTab.off[j] = old.off[o];
        longTab.cnt[j] = old.cnt[o]; longTab.slots.push(j);
      }
    }
    const L = longTab;
    let idx = (Math.imul(a, 2654435761) ^ Math.imul(b, 40503) ^ len) & (L.cap - 1);
    while (true) {
      if (L.a[idx] === 0) {
        L.a[idx] = a; L.b[idx] = b; L.len[idx] = len;
        L.off[idx] = start; L.cnt[idx] = 1; L.used++;
        L.slots.push(idx);
        break;
      }
      if (L.a[idx] === a && L.b[idx] === b && L.len[idx] === len &&
          buf.compare(buf, start, i, L.off[idx], L.off[idx] + len) === 0) {
        L.cnt[idx]++;
        break;
      }
      idx = (idx + 1) & (L.cap - 1);
    }
  }
}

const longEntries = longTab === null ? [] : longTab.slots.map((idx) => [
  buf.toString('latin1', longTab.off[idx], longTab.off[idx] + longTab.len[idx]),
  longTab.cnt[idx],
]);
const distinct = shortList.length + used + longEntries.length;
const outName = '/output/' + name.replace(/\.in$/, '.out');
if (distinct === 0) {
  try { writeFileSync(outName, ''); } catch { mkdirSync('/output', { recursive: true }); writeFileSync(outName, ''); }
  process.exit(0);
}

// 10th-place count threshold from the exact count distribution.
const allCounts = new Int32Array(distinct);
let p = 0;
for (let s = 0; s < shortList.length; s++) allCounts[p++] = shortCounts[shortList[s]];
for (let s = 0; s < used; s++) allCounts[p++] = counts[slotList[s]];
for (let s = 0; s < longEntries.length; s++) allCounts[p++] = longEntries[s][1];
allCounts.sort();
const threshold = distinct > 10 ? allCounts[distinct - 10] : allCounts[0];

function decode(k) {
  const chars = [];
  while (k > 0) {
    chars.push((k & 31) + 96);
    k >>= 5;
  }
  chars.reverse();
  return String.fromCharCode.apply(null, chars);
}

const cand = [];
for (let s = 0; s < shortList.length; s++) {
  const a = shortList[s];
  if (shortCounts[a] >= threshold) cand.push([decode(a), shortCounts[a]]);
}
for (let s = 0; s < used; s++) {
  const idx = slotList[s];
  if (counts[idx] >= threshold) cand.push([decode(ka[idx]) + decode(kb[idx]), counts[idx]]);
}
for (let s = 0; s < longEntries.length; s++) {
  if (longEntries[s][1] >= threshold) cand.push(longEntries[s]);
}
cand.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
let out = '';
const take = Math.min(10, cand.length);
for (let s = 0; s < take; s++) out += cand[s][0] + ' ' + cand[s][1] + '\n';
try { writeFileSync(outName, out); } catch { mkdirSync('/output', { recursive: true }); writeFileSync(outName, out); }
