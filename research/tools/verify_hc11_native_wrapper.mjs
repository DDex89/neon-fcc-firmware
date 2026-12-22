// Native subprocess-wrapper self-test only. Mock suites are not processor qualification.
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,appendFileSync,unlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('./run_hc11_synthetic_regression.mjs',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'hc11-native-wrapper-'));
const runner=join(dir,'run_hc11_synthetic_regression.mjs'),contract=join(dir,'hc11_synthetic_regression_contract.mjs'),a=join(dir,'mock_a.mjs'),b=join(dir,'mock_b.mjs');
const sha=path=>{const bytes=readFileSync(path);return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');};
const baseA='console.log(JSON.stringify({cases:2,checks:3,failures:0}));\n',baseB='console.log(JSON.stringify({cases:5,checks:7,failures:0}));\n';
let cases=0,checks=0;const results=[];
const ck=(v,msg)=>{checks++;if(!v)throw Error(msg);};
function setup(ac=baseA,bc=baseB){
 writeFileSync(a,ac);writeFileSync(b,bc);
 const pins=Object.fromEntries([runner,a,b].map(p=>[p===runner?'run_hc11_synthetic_regression.mjs':p===a?'mock_a.mjs':'mock_b.mjs',sha(p)]));
 writeFileSync(contract,'export const suites=[["mock_a",2,3],["mock_b",5,7]];\nexport const requiredBlobs='+JSON.stringify(pins)+';\n'+
 'export function verifySuite(name,r,exit){const s=suites.find(x=>x[0]===name);if(exit||r.cases!==s[1]||r.checks!==s[2]||r.failures!==0)throw Error("mock result mismatch");return {name,...r};}\n'+
 'export function combineResults(rows){if(rows.length!==2)throw Error("incomplete");return {suites:rows.length,cases:rows.reduce((a,r)=>a+r.cases,0),checks:rows.reduce((a,r)=>a+r.checks,0),failures:0};}\n');
}
function run(label,pattern=null){
 cases++;const r=spawnSync(process.execPath,[runner],{cwd:tmpdir(),encoding:'utf8',timeout:15000,windowsHide:true});
 if(r.error)throw r.error;
 if(pattern===null){ck(r.status===0,label+': '+r.stderr);const j=JSON.parse(r.stdout);ck(JSON.stringify(j.total)==='{"suites":2,"cases":7,"checks":10,"failures":0}',label+': total');ck(j.blobs['run_hc11_synthetic_regression.mjs']===sha(runner),label+': runner SHA');}
 else{ck(r.status!==0&&r.stderr.includes(pattern),label+': '+r.stderr);ck(!r.stdout.trim(),label+': unexpected success output');}
 results.push({label,status:'PASS'});
}
try{
 copyFileSync(source,runner);ck(sha(runner)==='f9f14d6de7b0a7962752d785984ff21f76483a47','published runner blob');
 setup();run('positive');
 setup();appendFileSync(a,'// drift\n');run('source drift','blob mismatch');
 setup();unlinkSync(a);run('missing file','ENOENT');
 setup('console.log("not-json");');run('malformed JSON','non-JSON stdout');
 setup('process.exitCode=7;');run('nonzero child exit','exit 7');
 setup('console.log(JSON.stringify({cases:1,checks:3,failures:0}));');run('wrong count','mock result mismatch');
 setup(baseA+'\nimport {appendFileSync} from "node:fs";appendFileSync(new URL("./mock_b.mjs",import.meta.url),"// drift\\n");\n');run('mid-run source change','source files changed during execution');
 console.log(JSON.stringify({scope:'native wrapper with mock suites only',node:process.version,runnerBlob:sha(runner),cases,checks,failures:0,results},null,2));
}finally{rmSync(dir,{recursive:true,force:true});}
