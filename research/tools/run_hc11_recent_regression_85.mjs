import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'profiles/HC11_RECENT_REGRESSION_85.json'),'utf8'));
const expectedManifestBlob='6044c668832ea8af7847757ac8e448ea25de49dd';
function blobHash(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');}
function countAssertions(stage,output){
 if(stage===69)return output.timing+output.smokeChecks+output.invalidChecks+output.aluChecks;
 if(stage===84)return output.checks;
 const groups=stage===77?output.totals:output;
 return Object.values(groups).reduce((n,g)=>n+g.checks,0);
}
const manifestBytes=readFileSync(join(root,'profiles/HC11_RECENT_REGRESSION_85.json'));
if(blobHash(manifestBytes)!==expectedManifestBlob)throw Error('manifest identity mismatch');
for(const item of [...manifest.dependencies,...manifest.tests]){
 if(blobHash(readFileSync(join(root,item.path)))!==item.blob)throw Error('input identity mismatch: '+item.path);
}
const results=[];
for(const item of manifest.tests){
 const run=spawnSync(process.execPath,[join(root,item.path)],{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024});
 if(run.error)throw run.error;
 if(run.status!==0)throw Error('test failed: '+item.path+'\n'+run.stderr);
 const assertions=countAssertions(item.stage,JSON.parse(run.stdout.trim()));
 if(assertions!==item.assertions)throw Error('assertion count mismatch: '+item.path);
 results.push({stage:item.stage,assertions,stdoutSha256:createHash('sha256').update(run.stdout).digest('hex')});
}
const total=results.reduce((n,r)=>n+r.assertions,0);
if(total!==manifest.expectedAssertions)throw Error('aggregate assertion mismatch');
console.log(JSON.stringify({snapshot:manifest.snapshot,total,results},null,2));
