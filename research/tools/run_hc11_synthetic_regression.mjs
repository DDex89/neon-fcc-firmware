// Run from any working directory: node tools/run_hc11_synthetic_regression.mjs
// Fixed local suite list. Does not run ECU ROM, use network, or change repository files.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {suites,requiredBlobs,verifySuite,combineResults} from './hc11_synthetic_regression_contract.mjs';
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const blobSha=bytes=>createHash('sha1').update("blob "+bytes.length+"\0").update(bytes).digest('hex');
const identities=()=>Object.fromEntries([...Object.keys(requiredBlobs),"hc11_synthetic_regression_contract.mjs",...suites.map(([name])=>name+".mjs")].map(name=>[name,blobSha(readFileSync(file(name)))]));
const before=identities();
for(const [name,expected] of Object.entries(requiredBlobs))if(before[name]!==expected)throw Error("blob mismatch: "+name+" expected "+expected+" actual "+before[name]);
const results=[];
for(const [name] of suites){
 const child=spawnSync(process.execPath,[file(name+".mjs")],{encoding:"utf8",timeout:300000,maxBuffer:16*1024*1024,windowsHide:true});
 if(child.error)throw child.error;
 if(child.status!==0)throw Error(name+": exit "+child.status+" signal "+child.signal+" "+child.stderr);
 let json;try{json=JSON.parse(child.stdout);}catch(e){throw Error(name+": non-JSON stdout: "+e.message);}
 const result=verifySuite(name,json,child.status);results.push(result);
 console.error(name+": PASS "+result.cases+" cases, "+result.checks+" checks");
}
const after=identities();
if(JSON.stringify(before)!==JSON.stringify(after))throw Error("source files changed during execution");
console.log(JSON.stringify({scope:"synthetic HC11 only",node:process.version,blobs:before,results,total:combineResults(results)},null,2));
