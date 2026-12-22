// Full 27-suite synthetic runner; preserve the phase-08 and phase-11 manifests and evidence.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {requiredBlobs,combineResults} from './hc11_synthetic_regression_contract.mjs';
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const blob=name=>{const bytes=readFileSync(file(name));return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');};
const supplemental=[
 ['verify_hc11_word_hook_contract.mjs','bbf5eaf152876c9c5663232d5e336ed826c46db0',24576,172032],
 ['verify_hc11_byte_hook_contract.mjs','41e57254942a4967ed8e72d6cb286b406fb01e44',65536,458752],
 ['verify_hc11_loop_timing_contract.mjs','2fd98aad921ab393a6f686b76e542520c596f973',18432,12625920,4190208],
 ['verify_hc11_subroutine_timing_contract.mjs','d22ba54db7261c73e0c96ef2694150a52e328d99',24576,1179648,368640],
 ['verify_hc11_clock_partition_contract.mjs','99d6a6cadedb6469e39d9016c2ee4bbba5755c34',13824,349440,undefined,188160]
];
const pins={...requiredBlobs,'hc11_synthetic_regression_contract.mjs':'29d6a4d4364fff75dedef1f248ae9cebba10c58f',...Object.fromEntries(supplemental.map(([name,sha])=>[name,sha]))};
const verifyFiles=()=>{for(const [name,sha] of Object.entries(pins))if(blob(name)!==sha)throw Error('blob mismatch: '+name);};
const execute=name=>{
 const child=spawnSync(process.execPath,[file(name)],{encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024,windowsHide:true});
 if(child.error)throw child.error;
 if(child.status!==0)throw Error(name+': exit '+child.status+' '+child.stderr);
 return {stdout:JSON.parse(child.stdout),exitCode:child.status,stderr:child.stderr};
};
verifyFiles();
const baseline=execute('run_hc11_synthetic_regression.mjs');
const base=combineResults(baseline.stdout.results);
if(JSON.stringify(base)!==JSON.stringify(baseline.stdout.total))throw Error('baseline totals mismatch');
for(const [name,sha] of Object.entries(requiredBlobs))if(baseline.stdout.blobs[name]!==sha)throw Error('baseline report blob mismatch: '+name);
if(baseline.stdout.blobs['hc11_synthetic_regression_contract.mjs']!==pins['hc11_synthetic_regression_contract.mjs'])throw Error('baseline contract mismatch');
const extra=[];const total={...base};
for(const [name,sha,cases,checks,instructions,events] of supplemental){
 const run=execute(name),r=run.stdout;
 if(r.cases!==cases||r.checks!==checks||r.failures!==0||(instructions!==undefined&&r.instructions!==instructions)||(events!==undefined&&r.events!==events))throw Error(name+': result mismatch');
 extra.push({name,blob:sha,...run});total.suites++;total.cases+=cases;total.checks+=checks;
}
verifyFiles();
console.log(JSON.stringify({scope:'native synthetic HC11; not physical timing or peripheral integration',node:process.version,runnerBlob:blob('run_hc11_full_synthetic_regression.mjs'),pins,baseline,supplemental:extra,total},null,2));
