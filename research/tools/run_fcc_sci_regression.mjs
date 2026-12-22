// Offline, hash-pinned regression runner for synthetic SCI fixtures only.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const dir=dirname(fileURLToPath(import.meta.url));
const base={
 fcc_sci_timed_model:'2a86046bf607bb2b348b8bd9437e3a7e19cf861c',
 fcc_sci_configured_model:'9e942aafd88d81668c25a9f1dcbd7286f671929c',
 fcc_sci_tx_control:'1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e',
 fcc_sci_rx_control:'956ea1b8f6529479dcd665aada957b04b35f6449',
 fcc_sci_control_model:'774c3ed1e8a5bfd9641754225ba0b597267df4e7',
 fcc_sci_composed_model:'9d215e1e6b6c121282e8c79755379eb9d880a97f',
};
const integration={
 verify_fcc_binary_isr:'5999dce85a74501bb8c99e82fd85ebedbcf558df',
 probe_fcc_audited_timing:'a30cabead19ac4fc55d1756657acc53db28f42d8',
 fcc_sci_clock_bridge:'79a673fd7045793453dfca70a6cf5a8f0bc709af',
 fcc_sci_control_bridge:'80af4f88336555e1179d964e2de3b5c0e5e20f6f',
};
const peripheralTests=[
 ['test_fcc_sci_timed_model','5ed910a120eee34934bbd1b224d7f3d564e27341',641],
 ['test_fcc_sci_configured_model','a95946308c129b63b7eceecc9f762ddb47f84956',12416],
 ['test_fcc_sci_tx_control','905e71bceae40030cd41e6137c4589840761482b',992],
 ['test_fcc_sci_rx_control','7ad1513aa672c790d5d71f61c621e59436384289',1440],
 ['test_fcc_sci_control_model','bd2d6ea8c75a080f0961df9e7246e450485c1bb6',416],
 ['test_fcc_sci_composed_model','ea08e224b037f24c6e8fd3014ef3d6bfddd2467a',1344],
 ['test_fcc_sci_reset_lifecycle','a57de687a03dcba57721ffb60d4b6987e9b54458',33280],
 ['test_fcc_sci_conformance','a487b8b171052155356b9d3f563dbb61ededcb85',1120],
];
const integrationTests=[
 ['test_fcc_sci_clock_bridge','047229c0f9410ebbdad49693180c62050b2afb23',19224],
 ['test_fcc_sci_control_bridge','f58f85e621e29c3652834d572c4530ed46e0b875',19260],
 ['test_fcc_sci_composed_cpu','8a773952a5ac4f3c4b7a6e1bbd37cb6e7a3f903c',19716],
 ['test_fcc_sci_host_restart','4cb52f8e33e51dcde8303f97664defabc1e30e1e',53184],
];
function verify(name,sha){
 const file=join(dir,name+'.mjs'),b=readFileSync(file);
 const actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 if(actual!==sha)throw Error('Git blob mismatch: '+name+' expected '+sha+' got '+actual);
}
function main(){
 const args=process.argv.slice(2);
 if(args.length>1||(args.length===1&&args[0]!=='--peripheral'))throw Error('usage: node run_fcc_sci_regression.mjs [--peripheral]');
 const partial=args.length===1;
 const tests=partial?peripheralTests:[...peripheralTests,...integrationTests];
 const models=partial?base:{...base,...integration};
 // Verify entire requested set before executing any module. Missing files are fatal.
 for(const [name,sha] of Object.entries(models))verify(name,sha);
 for(const [name,sha] of tests)verify(name,sha);
 const results=[];
 for(const [name,,expected] of tests){
  const child=spawnSync(process.execPath,[join(dir,name+'.mjs')],{encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});
  if(child.error||child.status!==0)throw Error(name+' failed: '+(child.error??child.stderr??child.status));
  const report=JSON.parse(child.stdout);
  if(report.checks!==expected)throw Error(name+' unexpected count: '+report.checks);
  results.push({module:name,checks:report.checks});
 }
 console.log(JSON.stringify({mode:partial?'peripheral-only':'full-synthetic',node:process.version,verifiedFiles:Object.keys(models).length+tests.length,checks:results.reduce((s,r)=>s+r.checks,0),results},null,2));
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
