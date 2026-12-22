// Exact-image C4 shutdown FDIV sensitivity. Uses the existing shutdown probe;
// the strict/ADC-only/scoped-RAM comparison remains in probe_fcc_c4_shutdown_delta.mjs.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {shutdownProbe} from './verify_fcc_shutdown.mjs';
const known={'C4+DTC':'538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8',composite:'81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13'};
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const rows=[];
for(const [index,image] of Object.keys(known).entries()){
 const bytes=Array.from(fs.readFileSync(process.argv[2+index]));
 if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!==known[image])throw Error('exact image required: '+image);
 for(const remainder of [0,65535,42330])for(const mode of ['cancel','rekey','powercut','corrupt']){
  let exceptions=0;const wrap=(f,dev)=>machine(f,{...dev,undefinedDivision(e){exceptions++;return dev.undefinedDivision?.(e);}});
  const r=shutdownProbe(wrap,{...base,chunks:[{start:0x1200,bytes}]},mode,{strict:false,remainder});
  const expected=mode!=='corrupt',issues=[];if(!r.done||r.error)issues.push('completion');
  if(r.done){if(mode==='cancel'){if(r.saved||r.count!==0||r.events.some(e=>e.p===0xfb30))issues.push('cancel');}
  else{if(!r.saved||r.saved.checksum!==r.saved.independent)issues.push('RAM checksum');if(r.romCheck?.actual!==51||r.romCheck?.expected!==51)issues.push('ROM checksum');if(r.branch!==expected||r.boot?.sp!==0x4ff)issues.push('restart');if(r.boot?.cells.join()!==(mode==='corrupt'?Array(13).fill(0):r.saved.cells).join())issues.push('adaptive');if(expected&&r.boot?.knock!==r.saved.knock)issues.push('knock');if(r.saved?.io.map(x=>x.p).join()!=='1026,1024,1033,1027,4141'||r.saved?.io.map(x=>x.v).join()!=='164,131,64,5,64')issues.push('IO order');}}
  rows.push({image,mode,remainder,exceptions,...r,issues});
 }
}
console.log(JSON.stringify({known,rows},null,2));if(rows.some(r=>r.issues.length))process.exitCode=2;
