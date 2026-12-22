// Extend the immutable 12-module synthetic SCI baseline without changing its pins.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const entries=[
 ['run_fcc_sci_regression.mjs','4b105c744a1cce644bf398ba8380ec2c761b9506',163033],
 ['test_fcc_sci_long_clock.mjs','01af2a0e5c0bf9b85ad571309266ddec7685eed3',8832],
 ['test_fcc_sci_ideal_frames.mjs','73810a32a180e68aa7b84f9fce80ec374f375086',139392],
];
try{
 if(process.argv.length!==2)throw Error('usage: node run_fcc_sci_regression_extended.mjs');
 for(const [name,sha] of entries){const b=readFileSync(join(dir,name));const actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(actual!==sha)throw Error('Git blob mismatch: '+name);}
 const results=[];
 for(const [name,,expected] of entries){const c=spawnSync(process.execPath,[join(dir,name)],{encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});if(c.error||c.status!==0)throw Error(name+' failed: '+(c.error??c.stderr??c.status));const report=JSON.parse(c.stdout);if(report.checks!==expected)throw Error(name+' unexpected count');results.push({module:name,...report});}
 if(results[0].mode!=='full-synthetic'||results[0].verifiedFiles!==22||results[0].results.length!==12)throw Error('incomplete baseline');
 console.log(JSON.stringify({mode:'extended-synthetic',node:process.version,verifiedFiles:25,testModules:14,checks:results.reduce((s,r)=>s+r.checks,0),results},null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
