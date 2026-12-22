import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
function adcModel({latency=4,low=[81,147,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]]}={}){
 if(!Number.isInteger(latency)||latency<1||[low,...high].length!==5||[low,...high].some(a=>a.length!==4||a.some(v=>!Number.isInteger(v)||v<0||v>255)))throw Error("ADC fixture");
 let pending=null,clock=0;const conversions=[],reads=[],writes=[];
 return {conversions,reads,writes,read(p,m){
  if(p>=0x1030&&p<=0x1034){reads.push({step:clock,p,value:m[p],busy:!!pending});return m[p];}
 },write(p,v,m){
  if(p>=0x400&&p<0x438||p>=0x1000&&p<0x1040)writes.push({step:clock,p,v});
  if(p!==0x1030)return false;
  if(v!==0x10&&v!==0x14)throw Error("unmodeled ADCTL "+v.toString(16));
  if(pending)throw Error("ADC conversion overwritten before completion");
  const mux=m[0x400]&3;pending={control:v,mux,values:[...(v===0x10?low:high[mux])],due:clock+latency+1};
  m[p]=v;return true;
 },afterInstruction(m,steps){
  clock=steps;
  if(pending&&clock>=pending.due){m.set(pending.values,0x1031);m[0x1030]=pending.control|128;conversions.push({...pending,step:clock});pending=null;}
 }};
}
export const checksum=m=>[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0);
export function checksumChecks(machine,fixture){
 const cpu=machine(fixture),m=cpu.m;let assertions=0;
 const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 const actual=()=>{const r=cpu.runSlice(0x5fef,0x300,{cc:0xd0},true);return r.a*256+r.b;};
 ck(actual()===0,"zero sum");
 for(let p=0;p<0x300;p++){m[p]=255;const included=p>=5&&p<0x37||p>=0x100&&p<0x14e;ck(actual()===(included?255:0),"coverage "+p.toString(16));m[p]=0;}
 m.fill(255,5,0x37);m.fill(255,0x100,0x14e);ck(actual()===32640,"maximum 128-byte sum");
 let rng=0x20261203;
 for(let i=0;i<64;i++){for(let p=0;p<0x300;p++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;m[p]=rng>>>24;}ck(actual()===checksum(m),"deterministic mixed RAM "+i);}
 return assertions;
}
export function warmProbe(machine,fixture,seed,limit=16){
 const adc=adcModel();let ticks=0,exceptions=0;const cpu=machine(fixture,{...adc,undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor){exceptions++;return 0;}},afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 cpu.m.set(seed);cpu.start(cpu.rw(0xfffe),{cc:0xd0});let points={},error=null,passes=0,boot=null,bootRAM=null;
 const snap=()=>({state:cpu.state(),checksum:cpu.rw(3),min:cpu.m[5],knock:cpu.rw(6),cells:[...cpu.m.slice(0xd,0x1a)],baro:cpu.m[0x33],map:cpu.m[0x8b],volatile:[cpu.m[0x37],cpu.m[0x14e],cpu.m[0x200]],protectedMarker:cpu.m[0x120]});
 for(let i=0;i<150000;i++){
  const p=cpu.state().pc;if([0x8e2b,0x8ed5,0x8f06].includes(p)&&!points[p])points[p]=snap();
  if(p===0x9280){if(cpu.state().sp!==0x4ff)throw Error("stack");if(!boot){boot=snap();bootRAM=cpu.m.slice(0,0x500);if(!limit)break;}else if(++passes===limit)break;}
  try{cpu.tick()}catch(e){error=String(e);break;}
 }
 return {points,boot,passes,error:error??(boot&&passes===limit?null:"budget"),exceptions,bootRAM};
}
export function warmMatrix(machine,fixture){
 const blank=new Uint8Array(0x500);blank[3]=255;blank[4]=255;
 const initial=warmProbe(machine,fixture,blank,0);if(initial.error||initial.points[0x8e2b].state.x!==0)throw Error("cold baseline");
 const seed=initial.bootRAM.slice();for(let i=0;i<13;i++)seed[0xd+i]=0x70+i;
 seed[5]=0x35;seed[6]=0x45;seed[7]=0x67;seed[0x120]=0x31;seed[0x37]=0x91;seed[0x14e]=0x92;seed[0x200]=0x93;
 const chk=checksum(seed);seed[3]=chk>>8;seed[4]=chk&255;
 const rows=[];let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 for(const [name,warm,mut] of [
  ["zero RAM + zero checksum",true,m=>m.fill(0)],["blank RAM + invalid checksum",false,m=>m.set(blank)],["valid retained RAM",true,m=>{}],
  ["low protected byte corruption",false,m=>m[0xd]^=1],["high protected byte corruption",false,m=>m[0x120]^=1],
  ["stored checksum corruption",false,m=>m[4]^=1],["AAA5 instead of checksum",false,m=>{m[3]=0xaa;m[4]=0xa5;}],
  ["outside protected ranges",true,m=>{m[0x37]^=255;m[0x14e]^=255;m[0x200]^=255;}],["compensating checksum collision",true,m=>{m[0xd]++;m[0xe]--;}]
 ]){
  const q=seed.slice();mut(q);const r=warmProbe(machine,fixture,q),branch=r.points[0x8e2b].state.x===0xaaa5;
  ck(!r.error&&r.passes===16,name+" main passes");ck(branch===warm,name+" branch");
  ck(r.points[0x8ed5].state.x===(warm?0x37:0xb)&&r.points[0x8ed5].state.y===(warm?0x14e:0x102),name+" clear boundaries");
  ck(JSON.stringify(r.boot.cells)===JSON.stringify(warm?[...q.slice(0xd,0x1a)]:Array(13).fill(0)),name+" adaptive cells");
  ck(r.boot.protectedMarker===(warm?q[0x120]:0),name+" protected marker");
  ck(r.points[0x8f06].volatile.every(v=>v===0),name+" volatile RAM cleared");
  ck(r.boot.baro>0&&r.boot.map>0,name+" MAP BARO initialized");
  ck(r.boot.checksum===(warm?0xaaa5:0),name+" runtime marker");
  if(warm)ck(r.boot.knock===(q[6]*256+q[7]),name+" knock retained");
  rows.push({name,warm:branch,computedChecksum:checksum(q),storedChecksum:q[3]*256+q[4],boot:r.boot,clearEntry:r.points[0x8ed5],passes:r.passes,exceptions:r.exceptions,error:r.error});
 }
 return {assertions,checksum:chk,rows};
}
if(!process.argv[2])throw Error('Usage: node tools/verify_fcc_warmboot.mjs <pinned Enhanced-255 image>');
const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
const fixture={...base,chunks:[{start:0x1200,bytes:image}]};
console.log(JSON.stringify({blob,checksumAssertions:checksumChecks(machine,fixture),...warmMatrix(machine,fixture)},null,2));
