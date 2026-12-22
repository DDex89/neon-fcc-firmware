// Stock-only S01 ordinary shutdown/retention regression. No output BIN.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
import {shutdownProbe} from './verify_fcc_shutdown.mjs';
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const hashes=[
 [5007033,'21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 [5269718,'62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const paths=process.argv.slice(2);
if(paths.length!==2)throw Error('Usage: node tools/probe_fcc_stock_s01_shutdown.mjs 5007033-enhanced.bin 5269718-enhanced.bin');
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const o=x=>x-0x1200,rows=[];let assertions=0;
function ck(ok,msg){assertions++;if(!ok)throw Error(JSON.stringify(msg));}
for(let i=0;i<hashes.length;i++){
 const [part,enhHash,stockHash]=hashes[i],enh=fs.readFileSync(paths[i]);
 if(enh.length!==60928||sha(enh)!==enhHash)throw Error('Enhanced identity '+part);
 const rom=restoreStock(enh);
 if(sha(rom)!==stockHash)throw Error('Stock identity '+part);
 const fixture={...base,chunks:[{start:0x1200,bytes:rom.slice(0,o(0xb600))},{start:0xb800,bytes:rom.slice(o(0xb800))}]};
 for(const ee of ['dump','erased','zero'])for(const mode of ['cancel','rekey','powercut','corrupt']){
  const seed=ee==='dump'?rom.slice(o(0xb600),o(0xb800)):Array(512).fill(ee==='erased'?255:0);
  let writes=[],pprog=[];
  const factory=(f,p)=>{let c=machine(f,{...p,write(addr,val,m){
    if(addr>=0xb600&&addr<0xb800){writes.push([addr,val]);throw Error('Unmodeled EEPROM write');}
    if(addr===0x103b)pprog.push(val);return p.write?.(addr,val,m)??false;
  }});c.m.set(seed,0xb600);return c;};
  const q=shutdownProbe(factory,fixture,mode,{strict:true}),key={part,ee,mode};
  ck(q.done&&!q.error,{...key,error:q.error});
  if(mode==='cancel')ck(!q.saved&&q.count===0&&!q.events.some(e=>e.p===0xfb30),key);
  else{
   ck(q.saved.checksum===q.saved.independent,key);
   ck(q.romCheck?.actual===q.romCheck?.expected,key);
   ck(q.saved.io.map(w=>w.p).join(',')==='1026,1024,1033,1027,4141',key);
   ck(q.saved.io.map(w=>w.v).join(',')==='164,131,64,5,64',key);
   ck(q.branch===(mode!=='corrupt'),key);ck(q.boot.sp===0x4ff,key);
   ck(JSON.stringify(q.boot.cells)===JSON.stringify(mode==='corrupt'?Array(13).fill(0):q.saved.cells),key);
   if(mode!=='corrupt')ck(q.boot.knock===q.saved.knock,key);
  }
  ck(writes.length===0,key);
  rows.push({...key,done:q.done,passes:q.passes,sum:q.saved?.checksum,branch:q.branch,romCheck:q.romCheck,pprog:[...new Set(pprog)],writes:writes.length,knock:q.boot?.knock});
 }
}
console.log(JSON.stringify({assertions,rows,strict:true,physicalQualification:false},null,2));
