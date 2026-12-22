// Replay of the existing ordinary offline synthetic HC11-119 host-fixture regression only.
// No downloads, firmware, device access, CI or new functional coverage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const pins={
  "test_hc11_host_branch_policy_119.mjs": "8e08c29b8fa50a777d5d10d7c0357a23a0055fb6",
  "synthetic_host_lifecycle.mjs": "408d49c1c95f52e907f8e7c8d46bbd573a7779b3",
  "host_snapshot_fixture.mjs": "dfcf1a1de3306bde85a0338381dcfc67544f137e",
  "fcc_synthetic_reset_fixture.mjs": "ad198c253093fac82b15a79f4a77a4a819d17386",
  "verify_fcc_binary_isr.mjs": "ab66b128d0b6ef3e836623676fa70b05c731e812",
  "probe_fcc_audited_timing.mjs": "a30cabead19ac4fc55d1756657acc53db28f42d8",
  "fcc_sci_composed_model.mjs": "9d215e1e6b6c121282e8c79755379eb9d880a97f",
  "fcc_sci_control_bridge.mjs": "80af4f88336555e1179d964e2de3b5c0e5e20f6f",
  "fcc_sci_timed_model.mjs": "2a86046bf607bb2b348b8bd9437e3a7e19cf861c",
  "fcc_sci_tx_control.mjs": "1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e",
  "fcc_sci_rx_control.mjs": "956ea1b8f6529479dcd665aada957b04b35f6449"
};
const suites=[['HC11-119','test_hc11_host_branch_policy_119.mjs',{cases:8,steps:40,forks:32,checks:192}]];
const pathFor=name=>fileURLToPath(new URL(name,import.meta.url));
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
function verify(){
 const observed={};
 for(const [name,expected] of Object.entries(pins)){
  const bytes=readFileSync(pathFor(name));
  const rawHash=gitBlob(bytes);
  // Git may materialize LF text as CRLF on Windows. Preserve every other byte.
  const canonical=rawHash===expected?bytes:Buffer.from(bytes.toString('latin1').replace(/\r\n/g,'\n'),'latin1');
  const canonicalHash=gitBlob(canonical);
  assert.equal(canonicalHash,expected,'Git blob mismatch after CRLF-only normalization: '+name+'; raw='+rawHash);
  observed[name]={gitBlob:canonicalHash,rawBlob:rawHash,lineEndings:rawHash===expected?'exact':'CRLF-normalized'};
 }
 return observed;
}
const inputs=verify(),baseline=new Map(),runs=[];
for(let round=1;round<=2;round++){
 const results=[];
 for(const [id,name,expected] of suites){
  const p=spawnSync(process.execPath,[pathFor(name)],{timeout:120000,maxBuffer:1024*1024,windowsHide:true});
  if(p.error)throw p.error;
  assert.equal(p.signal,null,id+' unexpected signal');
  assert.equal(p.status,0,id+' exit status; '+String(p.stderr));
  assert.equal(p.stderr.length,0,id+' stderr');
  const stdout=p.stdout.toString('utf8');
  const result=JSON.parse(stdout);
  assert.deepEqual(result,expected,id+' counters');
  const sha256=createHash('sha256').update(p.stdout).digest('hex');
  if(round===1)baseline.set(id,sha256);
  else assert.equal(sha256,baseline.get(id),id+' repeated stdout');
  results.push({id,exit:p.status,stderrBytes:p.stderr.length,stdoutSha256:sha256,...result});
 }
 assert.deepEqual(verify(),inputs,'input identities after round '+round);
 runs.push({round,results});
}
console.log(JSON.stringify({status:'PASS',node:process.version,platform:process.platform,inputs,runs,
 replayedAssertionsPerRound:suites.reduce((n,s)=>n+s[2].checks,0),newFunctionalAssertions:0},null,2));
