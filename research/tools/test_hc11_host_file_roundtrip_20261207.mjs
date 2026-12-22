// Ordinary offline test fixture: host JSON file roundtrip, not ECU persistence.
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
if (process.argv[2] === '--reader') {
  const state = typed(JSON.parse(readFileSync(process.argv[3], 'utf8')));
  const f = hostSnapshotFixture(state);
  const restored = plain(f.snapshot());
  const restarted = plain(f.restart({sessionPolicy: process.argv[4]}).snapshot());
  writeFileSync(process.argv[5], JSON.stringify(restarted) + '\n', 'utf8');
  process.stdout.write(JSON.stringify({restored, restarted, parent: plain(f.snapshot())}) + '\n');
} else {
  const root = mkdtempSync(join(tmpdir(), 'hc11-host-file-'));
  let cases = 0, childProcesses = 0, checks = 0;
  const eq = (actual, expected) => { assert.deepStrictEqual(actual, expected); checks++; };
  const self = fileURLToPath(import.meta.url);
  try {
    for (const sizes of [[0,0,0],[1,2,3],[17,64,256],[256,3,17]]) {
      for (const seed of [0, 79, 255]) {
        const initial = Object.fromEntries(keys.map((k,i) => [k, Array.from({length:sizes[i]}, (_,j) => (seed + i * 37 + j) % 256)]));
        for (const policy of ['clear','retain']) {
          const f = hostSnapshotFixture(typed(initial));
          const input = join(root, 'input.json'), output = join(root, 'output.json'), output2 = join(root, 'output2.json');
          const serialized = JSON.stringify(plain(f.snapshot())) + '\n';
          writeFileSync(input, serialized, 'utf8');
          const expected = {scratch: initial.scratch.map(() => 0), session: policy === 'clear' ? initial.session.map(() => 0) : initial.session, durable: initial.durable};
          const run = (source, destination, p) => {
            const c = spawnSync(process.execPath, [self, '--reader', source, p, destination], {encoding:'utf8'});
            childProcesses++;
            eq(c.status, 0); eq(c.signal, null); eq(c.stderr, '');
            return JSON.parse(c.stdout);
          };
          const first = run(input, output, policy);
          eq(first.restored, initial); eq(first.restarted, expected); eq(first.parent, initial);
          eq(readFileSync(input, 'utf8'), serialized);
          eq(JSON.parse(readFileSync(output, 'utf8')), expected);
          eq(plain(f.snapshot()), initial);
          const second = run(output, output2, 'retain');
          eq(second.restored, expected); eq(second.restarted, expected); eq(second.parent, expected);
          eq(readFileSync(output2, 'utf8'), readFileSync(output, 'utf8'));
          cases++;
        }
      }
    }
    console.log(JSON.stringify({cases, childProcesses, checks}));
  } finally { rmSync(root, {recursive:true,force:true}); }
}
