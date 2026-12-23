// Compares the two independent 68HC11 cores of this repository instruction by instruction:
// emulator/hc11.h (C) produced the vectors, research/tools/verify_fcc_binary_isr.mjs executes them again.
//   gcc -O2 -Iemulator -o build/core_vectors emulator/core_vectors.c && build/core_vectors 100 > build/vectors.txt
//   node emulator/core_compare.mjs build/vectors.txt
import fs from 'node:fs';
import {machine} from '../research/tools/verify_fcc_binary_isr.mjs';
const rom = new Uint8Array(16).fill(1);
const cpu = machine({cpuOnly: true, chunks: [{start: 0x2000, bytes: Array.from(rom)}]}), m = cpu.m;
let n = 0, bad = 0; const seen = new Set(), diff = new Map(), skip = new Map();
for (const line of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  if (!line) continue;
  const f = line.trim().split(/\s+/), code = f[1].match(/../g).map(h => parseInt(h, 16));
  const key = [0x18, 0x1a, 0xcd].includes(code[0]) ? f[1].slice(0, 4) : f[1].slice(0, 2);
  let q = Number(f[0]) >>> 0;
  for (let a = 0x20; a < 0x400; a++) { q = (Math.imul(q, 1103515245) + 12345) >>> 0; m[a] = q >>> 16 & 255; }
  code.forEach((v, i) => { m[0x2000 + i] = v; });
  const [a, b, x, y, sp, cc] = f.slice(2, 8).map(Number), want = f.slice(8, 15).map(Number), cycles = Number(f[15]), hash = Number(f[16]);
  let s;
  try { cpu.start(0x2000, {a, b, x, y, sp, cc}); const t0 = cpu.clock?.() ?? 0; s = cpu.tick(); s.cy = (cpu.clock?.() ?? 0) - t0; }
  catch (e) { skip.set(key, e.message); continue; }
  let h = 2166136261; for (let p = 0x20; p < 0x400; p++) { h = Math.imul(h ^ m[p], 16777619) >>> 0; }
  n++; seen.add(key);
  const got = [s.a, s.b, s.x, s.y, s.sp, s.pc, s.cc], names = ['a', 'b', 'x', 'y', 'sp', 'pc', 'cc'];
  if (key === '19') want[6] = want[6] & ~2 | s.cc & 2;                  // DAA: V is undefined in the reference manual
  const d = names.filter((_, i) => got[i] !== want[i]).map(k => k === 'cc' ? 'cc^' + (s.cc ^ want[6]).toString(16) : k);
  if (h !== hash) d.push('memory');
  if (s.cy !== cycles) d.push('cycles ' + s.cy + ' / ' + cycles);
  if (d.length) { bad++; const t = key + ': ' + d.join(', '); diff.set(t, (diff.get(t) ?? 0) + 1); }
}
console.log(`${n} vectors, ${seen.size} opcodes, ${bad} differences, not executed by the JavaScript core: ${[...skip].map(([k, v]) => k + ' (' + v + ')').join('; ') || 'none'}`);
for (const [k, v] of [...diff].slice(0, 60)) console.log(v, k);
process.exit(bad ? 1 : 0);
