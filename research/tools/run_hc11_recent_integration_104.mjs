// Reproduce five previously recorded offline nominal model/host fixture tests.
// Fixed inputs; no ROM, device I/O, network, or CI invocation.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = dirname(fileURLToPath(import.meta.url));
const pins = {
  'fcc_sci_composed_model.mjs': '9d215e1e6b6c121282e8c79755379eb9d880a97f',
  'fcc_sci_control_bridge.mjs': '80af4f88336555e1179d964e2de3b5c0e5e20f6f',
  'fcc_sci_rx_control.mjs': '956ea1b8f6529479dcd665aada957b04b35f6449',
  'fcc_sci_timed_model.mjs': '2a86046bf607bb2b348b8bd9437e3a7e19cf861c',
  'fcc_sci_tx_control.mjs': '1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e',
  'fcc_synthetic_reset_fixture.mjs': 'ad198c253093fac82b15a79f4a77a4a819d17386',
  'host_snapshot_fixture.mjs': 'dfcf1a1de3306bde85a0338381dcfc67544f137e',
  'probe_fcc_audited_timing.mjs': 'a30cabead19ac4fc55d1756657acc53db28f42d8',
  'synthetic_host_lifecycle.mjs': '408d49c1c95f52e907f8e7c8d46bbd573a7779b3',
  'verify_fcc_binary_isr.mjs': 'ab66b128d0b6ef3e836623676fa70b05c731e812',
  'test_hc11_nominal_timer_sci_isolation_98.mjs': 'f80b80e74ad41c34c5b74ac5b437577ea4ccdbf1',
  'test_hc11_nominal_cpu_timer_sci_99.mjs': '0718a55c69ac2a48b565e2192c79ebaf9d041bc8',
  'test_hc11_host_snapshot_regions_101.mjs': '14b7e23b801ae5427378ce449220779811c74586',
  'test_hc11_host_lifecycle_regions_102.mjs': '94aa4760f5497d96b46b5c41d7821a2910347f2c',
  'test_hc11_nominal_prescaled_clock_103.mjs': 'a8fa66c29095fcad2f4050331db72ed53f823f74'
};
const suites = [
  [98, 'test_hc11_nominal_timer_sci_isolation_98.mjs', 6912, 'dc6b3404912ae2ecfc263971446c108dbca578c2b7c8f13bc653bffb06213521'],
  [99, 'test_hc11_nominal_cpu_timer_sci_99.mjs', 5720282, '9855d58b9d4a0e6458c5678659ca7d13c9fd116e9d4cb17916fdc10299fc390b'],
  [101, 'test_hc11_host_snapshot_regions_101.mjs', 4212, '3a5b97fdac901fe43cacef84308c725ed0cd8b64fca700488af82ba1cf8d3e0f'],
  [102, 'test_hc11_host_lifecycle_regions_102.mjs', 1296, '3177cd5d94e8bc26b43991591cdbb16843d8c6784dbabe459ae3db22af1ad994'],
  [103, 'test_hc11_nominal_prescaled_clock_103.mjs', 420, '2cade14391e26c686464b9b07c783aaf480fb469e039fe712623ffff8b7d32a5']
];
function verifyPins() {
  for (const [name, expected] of Object.entries(pins)) {
    const bytes = readFileSync(join(root, name));
    const actual = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (actual !== expected) throw new Error(`source identity mismatch: ${name}`);
  }
  return Object.keys(pins).length;
}
const before = verifyPins();
const results = [];
for (const [stage, name, expectedChecks, expectedOutput] of suites) {
  const run = spawnSync(process.execPath, [join(root, name)], { cwd: root, timeout: 120000, maxBuffer: 1048576 });
  if (run.error || run.status !== 0 || run.stderr.length) throw new Error(`suite did not complete cleanly: ${name}: ${run.error || run.stderr}`);
  const hash = createHash('sha256').update(run.stdout).digest('hex');
  const output = JSON.parse(run.stdout.toString('utf8'));
  if (output.checks !== expectedChecks || hash !== expectedOutput) throw new Error(`recorded result mismatch: ${name}`);
  results.push({ stage, name, output, sha256: hash, status: 'PASS' });
}
const after = verifyPins();
console.log(JSON.stringify({ node: process.version, pinsBefore: before, pinsAfter: after, suites: results, replayedChecks: results.reduce((n, r) => n + r.output.checks, 0), newCoverage: 0 }, null, 2));
