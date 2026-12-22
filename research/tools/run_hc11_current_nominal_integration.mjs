// Current-core nominal offline synthetic compatibility. Historical runners remain immutable.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const pins=Object.freeze({
  "fcc_sci_clock_bridge.mjs": "79a673fd7045793453dfca70a6cf5a8f0bc709af",
  "fcc_sci_composed_model.mjs": "9d215e1e6b6c121282e8c79755379eb9d880a97f",
  "fcc_sci_configured_model.mjs": "9e942aafd88d81668c25a9f1dcbd7286f671929c",
  "fcc_sci_control_bridge.mjs": "80af4f88336555e1179d964e2de3b5c0e5e20f6f",
  "fcc_sci_control_model.mjs": "774c3ed1e8a5bfd9641754225ba0b597267df4e7",
  "fcc_sci_rx_control.mjs": "956ea1b8f6529479dcd665aada957b04b35f6449",
  "fcc_sci_timed_model.mjs": "2a86046bf607bb2b348b8bd9437e3a7e19cf861c",
  "fcc_sci_tx_control.mjs": "1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e",
  "fcc_synthetic_reset_fixture.mjs": "ad198c253093fac82b15a79f4a77a4a819d17386",
  "host_snapshot_fixture.mjs": "dfcf1a1de3306bde85a0338381dcfc67544f137e",
  "probe_fcc_audited_timing.mjs": "a30cabead19ac4fc55d1756657acc53db28f42d8",
  "run_fcc_sci_regression.mjs": "4b105c744a1cce644bf398ba8380ec2c761b9506",
  "run_fcc_sci_regression_extended.mjs": "92803295da55e1bca5197264fd03663b9996f1fb",
  "synthetic_host_lifecycle.mjs": "408d49c1c95f52e907f8e7c8d46bbd573a7779b3",
  "test_fcc_sci_clock_bridge.mjs": "047229c0f9410ebbdad49693180c62050b2afb23",
  "test_fcc_sci_composed_cpu.mjs": "8a773952a5ac4f3c4b7a6e1bbd37cb6e7a3f903c",
  "test_fcc_sci_composed_model.mjs": "ea08e224b037f24c6e8fd3014ef3d6bfddd2467a",
  "test_fcc_sci_configured_model.mjs": "a95946308c129b63b7eceecc9f762ddb47f84956",
  "test_fcc_sci_conformance.mjs": "a487b8b171052155356b9d3f563dbb61ededcb85",
  "test_fcc_sci_control_bridge.mjs": "f58f85e621e29c3652834d572c4530ed46e0b875",
  "test_fcc_sci_control_model.mjs": "bd2d6ea8c75a080f0961df9e7246e450485c1bb6",
  "test_fcc_sci_host_restart.mjs": "4cb52f8e33e51dcde8303f97664defabc1e30e1e",
  "test_fcc_sci_ideal_frames.mjs": "73810a32a180e68aa7b84f9fce80ec374f375086",
  "test_fcc_sci_long_clock.mjs": "01af2a0e5c0bf9b85ad571309266ddec7685eed3",
  "test_fcc_sci_reset_lifecycle.mjs": "a57de687a03dcba57721ffb60d4b6987e9b54458",
  "test_fcc_sci_rx_control.mjs": "7ad1513aa672c790d5d71f61c621e59436384289",
  "test_fcc_sci_scope.mjs": "7573574c216407f834a6a26ee1da9f61ba0c6bb9",
  "test_fcc_sci_timed_model.mjs": "5ed910a120eee34934bbd1b224d7f3d564e27341",
  "test_fcc_sci_tx_control.mjs": "905e71bceae40030cd41e6137c4589840761482b",
  "test_fcc_sci_word_registers.mjs": "0f455be6ac236da83e7b92c8bf9f92a1ab2b3373",
  "test_fcc_synthetic_reset_contract.mjs": "c34647404ba5f5470034b3eb07b5f2c930e31e6e",
  "test_fcc_synthetic_reset_fixture.mjs": "66e9fcd0f4e49da9eb92686935a8a0ddda8f1260",
  "test_host_snapshot_fixture.mjs": "f28e1896d3b8ca3d1e80e14b71cd2e925084441d",
  "test_synthetic_host_lifecycle.mjs": "9a9033d00140b998925947a4bf0af03712a8012f",
  "verify_fcc_binary_isr.mjs": "ab66b128d0b6ef3e836623676fa70b05c731e812",
  "run_synthetic_host_regression.mjs": "36f9d502249f2ef56c015cd01f669583a35e5526"
});
const tests=Object.freeze([
  [
    "test_fcc_sci_timed_model.mjs",
    641
  ],
  [
    "test_fcc_sci_configured_model.mjs",
    12416
  ],
  [
    "test_fcc_sci_tx_control.mjs",
    992
  ],
  [
    "test_fcc_sci_rx_control.mjs",
    1440
  ],
  [
    "test_fcc_sci_control_model.mjs",
    416
  ],
  [
    "test_fcc_sci_composed_model.mjs",
    1344
  ],
  [
    "test_fcc_sci_reset_lifecycle.mjs",
    33280
  ],
  [
    "test_fcc_sci_conformance.mjs",
    1120
  ],
  [
    "test_fcc_sci_clock_bridge.mjs",
    19224
  ],
  [
    "test_fcc_sci_control_bridge.mjs",
    19260
  ],
  [
    "test_fcc_sci_composed_cpu.mjs",
    19716
  ],
  [
    "test_fcc_sci_host_restart.mjs",
    53184
  ],
  [
    "test_fcc_sci_long_clock.mjs",
    8832
  ],
  [
    "test_fcc_sci_ideal_frames.mjs",
    139392
  ],
  [
    "test_fcc_sci_word_registers.mjs",
    221408
  ],
  [
    "test_fcc_sci_scope.mjs",
    1194
  ],
  [
    "test_fcc_synthetic_reset_contract.mjs",
    57348
  ],
  [
    "test_fcc_synthetic_reset_fixture.mjs",
    67176
  ],
  [
    "test_host_snapshot_fixture.mjs",
    552
  ],
  [
    "test_synthetic_host_lifecycle.mjs",
    432
  ]
]);
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const blob=name=>{const b=readFileSync(file(name));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
function verify(){for(const [name,expected] of Object.entries(pins)){if(blob(name)!==expected)throw Error('Git blob mismatch: '+name);}}
try{
 if(process.argv.length!==2)throw Error('usage: node run_hc11_current_nominal_integration.mjs');
 verify();
 const results=[];
 for(const [name,expected] of tests){
  const child=spawnSync(process.execPath,[file(name)],{encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024,windowsHide:true});
  if(child.error||child.status!==0||child.stderr)throw Error(name+': '+(child.error??child.stderr??child.status));
  const r=JSON.parse(child.stdout);if(r.checks!==expected)throw Error(name+': unexpected checks '+r.checks);
  results.push({module:name,checks:r.checks,exitCode:child.status,stderr:child.stderr,stdoutSha256:createHash('sha256').update(child.stdout).digest('hex')});
 }
 verify();
 console.log(JSON.stringify({mode:'current-core-nominal-synthetic',node:process.version,runnerBlob:blob('run_hc11_current_nominal_integration.mjs'),verifiedFiles:Object.keys(pins).length,coreBlob:pins['verify_fcc_binary_isr.mjs'],testModules:results.length,checks:results.reduce((n,r)=>n+r.checks,0),results},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
