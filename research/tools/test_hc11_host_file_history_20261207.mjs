// Generic offline snapshot history test. No device or firmware access.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hostSnapshotFixture } from './host_snapshot_fixture.mjs';
const keys = ['scratch', 'session', 'durable'];
const plain = state => Object.fromEntries(keys.map(k => [k, Array.from(state[k])]));
const typed = state => Object.fromEntries(keys.map(k => [k, Uint8Array.from(state[k])]));
const encode = state => JSON.stringify(state) + '\n';
if (process.argv[2] === '--read-snapshot') {
  const f = hostSnapshotFixture(typed(JSON.parse(readFileSync(process.argv[3], 'utf8'))));
  process.stdout.write(encode(plain(f.snapshot())));
} else {
  const root = mkdtempSync(join(tmpdir(), 'hc11-host-history-'));
  const self = fileURLToPath(import.meta.url);
  let cases = 0, snapshots = 0, childProcesses = 0, checks = 0;
  const eq = (a,b) => { assert.deepStrictEqual(a,b); checks++; };
  try {
    for (const sizes of [[0,2,3],[1,0,17],[17,64,256]]) {
      for (const seed of [0,79,255]) {
        const stateAt = generation => Object.fromEntries(keys.map((k,i) => [k, Array.from({length:sizes[i]}, (_,j) => (seed + i*37 + j + generation*53) % 256)]));
        const f = hostSnapshotFixture(typed(stateAt(0)));
        const paths = [];
        for (let g=0; g<3; g++) {
          f.replace(typed(stateAt(g)));
          const p = join(root, `case-${cases}-generation-${g}.json`);
          writeFileSync(p, encode(plain(f.snapshot())), 'utf8');
          eq(readFileSync(p,'utf8'), encode(stateAt(g)));
          paths.push(p); snapshots++;
        }
        f.replace(typed(stateAt(3)));
        for (const order of [[2,1,0],[0,1,2]]) {
          for (const g of order) {
            const c = spawnSync(process.execPath,[self,'--read-snapshot',paths[g]],{encoding:'utf8'});
            childProcesses++;
            eq(c.status,0); eq(c.signal,null); eq(c.stderr,'');
            eq(c.stdout,encode(stateAt(g)));
            eq(readFileSync(paths[g],'utf8'),encode(stateAt(g)));
            eq(plain(f.snapshot()),stateAt(3));
          }
        }
        for (let g=0; g<3; g++) eq(readFileSync(paths[g],'utf8'),encode(stateAt(g)));
        cases++;
      }
    }
    console.log(JSON.stringify({cases,snapshots,childProcesses,checks}));
  } finally { rmSync(root,{recursive:true,force:true}); }
}
