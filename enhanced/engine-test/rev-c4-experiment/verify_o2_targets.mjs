// O2/adaptive branch-target repair: the ORIGINAL 5007033 firmware is the oracle.
// Runs the two affected routines from the original, the unrepaired and the repaired
// image with the same inputs in vacuum (where the Rev C pressure gate is transparent)
// and compares every register, the condition codes and RAM $0000-$03FF at return.
// Carry is counted apart: the Rev C pressure gate returns CLC on the cell-write path,
// and the only caller (MainSubLoop) does not read carry after this call.
//
//   python3 tools/build.py 5007033
//   python3 enhanced/engine-test/rev-c4-experiment/build_o2_targets_experiment.py --out OUT --bench-only
//   node verify_o2_targets.mjs build/5007033.bin REPAIRED.bin [UNREPAIRED.bin ...]
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from '../../../research/tools/verify_fcc_binary_isr.mjs';

const [stockPath, fixedPath, ...brokenPaths] = process.argv.slice(2);
const load = p => fs.readFileSync(p);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const stockBytes = load(stockPath);
if (sha(stockBytes) !== '12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6') throw Error('not the original 5007033');
const base = JSON.parse(fs.readFileSync(new URL('../../../research/profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json', import.meta.url), 'utf8'));
const cpu = bytes => machine({...base, chunks: [{start: 0x1200, bytes: Array.from(bytes)}]});
const I = 0x10;

// Same RAM in every image. MAP16 180 < BARO 200, no MAP/TPS fault, BARO valid.
function seed(m, s) {
  m.fill(0, 0, 0x400);
  m[0x43b] = 0; m[0x49e] = 0; m[0x464] = 0; m[0x465] = 180; m[0x466] = 1; m[0x33] = 200; m[0x8b] = 180;
  for (const [k, v] of Object.entries(s)) m[k] = v;
}
function run(c, entry, init, s) {
  seed(c.m, s);
  try { c.runSlice(entry, 0x1200, {...init, cc: 0}, true); } catch (e) { return {stop: String(e.message).slice(0, 60), iMasked: !!(c.state().cc & I)}; }
  const {a, b, x, y, sp, cc} = c.state();
  return {key: [a, b, x, y, sp, cc & ~1].join(), carry: cc & 1, ram: Buffer.from(c.m.slice(0, 0x400)), iMasked: !!(cc & I)};
}
function* adaptive() {                       // AdaptiveMemory_UpdateCellIfRequired, $4CA9
  for (let ptr = 0; ptr < 14; ptr++) for (let old = 0; old < 256; old++)
    for (const af of [0, 1, 0x7f, 0x80, 0xff]) for (const open of [0, 0x80])
      for (const t of [0, 1, open ? 8 : 7, open ? 9 : 8, 20, 255])
        yield [0x4ca9, {a: 0x5a, b: 0xa5, x: 0x1234, y: 0x4321},
          {0xb9: ptr, [0x0d + ptr]: old, 0xaf: af, 0x65: open, 0x9a: 1, 0x9b: 0x13, 0xb8: t}];
}
function* feedback() {                       // limit/accept tail of the O2 counter update, $4C3E
  for (let a = 0; a < 256; a++) for (const f73 of [0, 4]) for (const air of [0, 4]) for (const prior of [0, 0x55, 0xff])
    for (const b of [0, 0x7f, 0x80]) yield [0x4c3e, {a, b, x: 0x1234, y: 0x4321}, {0x73: f73, 0x112: air, 0xaf: prior}];
}
function compare(name, bytes) {
  const s = cpu(stockBytes), c = cpu(bytes), out = {};
  for (const [label, gen] of [['adaptive $4CA9', adaptive], ['feedback $4C3E', feedback]]) {
    let cases = 0, differ = 0, carryOnly = 0, masked = 0, stopped = 0;
    for (const [entry, init, ram] of gen()) {
      const p = run(s, entry, init, ram), q = run(c, entry, init, ram);
      if (p.stop || p.iMasked) throw Error('original did not return cleanly: ' + JSON.stringify(p.stop));
      cases++;
      if (q.stop) stopped++;
      if (q.iMasked) masked++;
      if (q.stop || q.key !== p.key || !q.ram.equals(p.ram)) differ++;
      else if (q.carry !== p.carry) carryOnly++;
    }
    out[label] = {cases, differ, carryOnly, returnedOrStoppedWithInterruptsMasked: masked, stoppedOnBadInstruction: stopped};
  }
  console.log(name, JSON.stringify(out));
  return Object.values(out).every(r => r.differ === 0);
}
const ok = compare('repaired   ' + sha(load(fixedPath)).slice(0, 12), load(fixedPath));
let allBrokenDiffer = true;
for (const p of brokenPaths) if (compare('unrepaired ' + sha(load(p)).slice(0, 12), load(p))) allBrokenDiffer = false;
if (!ok || !allBrokenDiffer) { console.error('FAIL'); process.exit(1); }
console.log('PASS');
