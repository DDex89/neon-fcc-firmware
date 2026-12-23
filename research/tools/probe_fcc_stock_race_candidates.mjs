// Executes race candidates from docs/en/isr_races.md on the ORIGINAL 5007033 code.
// For every candidate the real main-program instructions run, and at each instruction boundary the real
// instructions of the interrupt handler that write the same variable run once. A final value that neither
// "handler first" nor "handler last" can produce is a lost update.
//
//   python3 tools/build.py 5007033 && node research/tools/probe_fcc_stock_race_candidates.mjs build/5007033.bin
//
// This proves the instruction sequences, not how often a running engine reaches them.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const bytes = fs.readFileSync(process.argv[2]);
if (crypto.createHash('sha256').update(bytes).digest('hex') !== '12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6') throw Error('not the original 5007033');
const base = JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json', import.meta.url), 'utf8'));
const cpu = machine({...base, chunks: [{start: 0x1200, bytes: Array.from(bytes)}]}), m = cpu.m;
const run = (from, to) => { for (let n = 0; !to.includes(from.pc) && n < 400; n++) { cpu.tick(); from = cpu.state(); } if (!to.includes(from.pc)) throw Error('no exit'); return from; };
const go = (pc, init) => { cpu.start(pc, init); return cpu.state(); };

// main [from, exits], handler [from, exits], ram seeds (first = main and handler input), watched bytes
const CASES = [
  {id: 'KnockRetardSum $C9', main: [0xad20, [0xad27]], isr: [0x8978, [0x897e]], ram: {0xc9: 10}, watch: [0xc9], y: 0, force: m => { m[0xc9] = (m[0xc9] + 5) & 255; }},
  {id: 'CrankActivityTimer $014E', main: [0xf88c, [0xf895]], isr: [0x7a85, [0x7a8a]], ram: {0x14e: 9}, watch: [0x14e]},
  {id: 'AIS start delay $B0', main: [0xb14a, [0xb173]], isr: [0x83c5, [0x83ca]], ram: {0xb0: 3, 0x71: 0, 0x76: 0xff}, watch: [0xb0]},
  {id: 'Adaptive timer $B8', main: [0x4d7b, [0x4d8a]], isr: [0x88b8, [0x88bb]], ram: {0xb8: 40}, watch: [0xb8]},
  {id: 'IsoTimer $048D', main: [0x1e0e, [0x1e17]], isr: [0x1d2f, [0x1d34]], ram: {0x48d: 2}, watch: [0x48d]},
  {id: 'BitFlags049E $4A22 (ISO start)', main: [0x4a16, [0x4a3b, 0x4a11]], isr: [0x1b3b, [0x1b43]], ram: {0x49e: 4, 0x7a: 10}, watch: [0x49e], b: 10},
  {id: 'BitFlags049E $4A31 (ISO start)', main: [0x4a16, [0x4a3b, 0x4a11]], isr: [0x1b3b, [0x1b43]], ram: {0x49e: 0, 0x7a: 255}, watch: [0x49e], b: 255},
  {id: 'BitFlags049E $65F2 (ISO start)', main: [0x65f2, [0x65fa]], isr: [0x1b3b, [0x1b43]], ram: {0x49e: 0}, watch: [0x49e]},
  {id: 'BitFlags049E $E2F6 (ISO start)', main: [0xe2f6, [0xe2fe]], isr: [0x1b3b, [0x1b43]], ram: {0x49e: 0}, watch: [0x49e]},
  {id: 'BitFlags049E $E2F6 (ISO end)', main: [0xe2f6, [0xe2fe]], isr: [0x1b5e, [0x1b66]], ram: {0x49e: 1}, watch: [0x49e]},
  {id: 'Cam/crank counter $F3 (crank event)', main: [0x81ed, [0x81fc, 0x8228, 0x820e]], isr: [0x7a95, [0x7aa0, 0x7aa5]], ram: {0xf3: 0x0d}, watch: [0xf3], pre: m => { m[0xf3] = 0x0d; }, isrForce: true},
  {id: 'Cam/crank counter $F3 (sync loss flag)', main: [0x81ed, [0x81fc, 0x8228]], isr: [0x7a55, [0x7a58]], ram: {0xf3: 0x0d}, watch: [0xf3], x: 0x1000},
  {id: 'Fault reset timer $5C', main: [0x5fc3, [0x5fd6, 0x5fe2]], isr: [0x5fc3, [0x5fd6, 0x5fe2]], ram: {0x5c: 0}, watch: [0x5c], a: 1, isrA: 8},
  {id: 'Fault reset timer $5C (decay)', main: [0x5e0c, [0x5e19]], isr: [0x5fc3, [0x5fd6, 0x5fe2]], ram: {0x5c: 0x38}, watch: [0x5c], isrA: 8},
  {id: 'AIS position $09 re-zero', main: [0x3b03, [0x3b15, 0x3b18]], isr: [0x1590, [0x15cf, 0x15d1]], ram: {0xbd: 0, 0x09: 0, 0xb2: 0, 0xd7: 1, 0x31: 0, 0x1c5: 0}, watch: [0x09, 0x31], isrB: 0x09},
  {id: 'DTC count $010D (Mode 04 erase)', main: [0x5b9c, [0x5bab]], isr: [0x542c, [0x54e3]], ram: {0x10d: 3, 0x139: 0x10, 0x11a: 0}, watch: [0x10d, 0x139], x: 0x139, a: 2},
];
function seed(c) { m.fill(0, 0, 0x500); for (const [k, v] of Object.entries(c.ram)) m[k] = v; m[0x1000] = 0x85; }
const init = c => ({a: c.a ?? 0, b: c.b ?? 0, x: c.x ?? 0x1000, y: c.y ?? 0, sp: 0x4f0, cc: 0});
function handler(c) {
  if (c.force) return c.force(m);
  run(go(c.isr[0], {a: c.isrA ?? 0, b: c.isrB !== undefined ? m[c.isrB] : 0, x: 0x1000, y: 0, sp: 0x4d0, cc: 0x10}), c.isr[1]);
}
let bad = 0;
for (const c of CASES) {
  const value = () => c.watch.map(p => m[p].toString(16).padStart(2, '0')).join(' ');
  seed(c); handler(c); run(go(c.main[0], init(c)), c.main[1]); const first = value();
  seed(c); run(go(c.main[0], init(c)), c.main[1]); handler(c); const last = value();
  const lost = [], legal = new Set([first, last]);
  let positions = 0;
  for (let k = 1; ; k++) {
    seed(c); let s = go(c.main[0], init(c)), n = 0;
    while (n < k && !c.main[1].includes(s.pc)) { cpu.tick(); s = cpu.state(); n++; }
    if (c.main[1].includes(s.pc)) break;
    if (s.cc & 0x10) continue;                       // main has interrupts masked here
    positions++;
    handler(c); run(go(s.pc, s), c.main[1]);
    if (!legal.has(value())) lost.push('$' + s.pc.toString(16).toUpperCase() + ' -> ' + value());
  }
  if (lost.length) bad++;
  console.log(`${lost.length ? 'LOST ' : 'ok   '} ${c.id}: handler first ${first}, handler last ${last}, ${positions} positions${lost.length ? ', nonserial at ' + lost.join('; ') : ''}`);
}
console.log(`${CASES.length} cases, ${bad} with a lost update`);
