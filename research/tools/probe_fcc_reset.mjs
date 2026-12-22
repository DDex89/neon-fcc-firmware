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
export function resetOpcodeChecks(machine,base){
 let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 const p=0x6000,rom=[0x47,0x1b,0xcd,0xee,1,0x18,0xed,1,0x8e,0x04,0xef,0x6e,2,0x01,0x01];const cpu=machine({...base,chunks:[...base.chunks,{start:p,bytes:rom}]});
 for(let a=0;a<256;a++)for(let c=0;c<2;c++){const r=cpu.runSlice(p,p+1,{a,cc:0x10|c}),v=(a>>>1)|(a&128);ck(r.a===v&&(r.cc&15)===((v===0?4:v&128?8:0)|((!!(v&128)!==!!(a&1))?2:0)|(a&1)),"ASRA");}
 for(let a=0;a<256;a++)for(let b=0;b<256;b++){const r=cpu.runSlice(p+1,p+2,{a,b,cc:0xd0}),raw=a+b,v=raw&255;ck(r.a===v&&r.b===b&&r.cc===(0xd0|(((a&15)+(b&15)>15)?32:0)|(v===0?4:v&128?8:0)|(raw>255?1:0)|((~(a^b)&(a^v)&128)?2:0)),"ABA");}
 for(const v of [0,1,0x7fff,0x8000,0xffff]){
  cpu.m[0x201]=v>>8;cpu.m[0x202]=v&255;let r=cpu.runSlice(p+2,p+5,{x:0x300,y:0x200,cc:0x13});ck(r.x===v&&r.y===0x200&&(r.cc&15)===((v===0?4:v&32768?8:0)|1),"LDX Y");
  r=cpu.runSlice(p+5,p+8,{a:v>>8,b:v&255,x:0x300,y:0x200,cc:0x13});ck(cpu.rw(0x201)===v&&(r.cc&15)===((v===0?4:v&32768?8:0)|1),"STD Y");
 }
 cpu.start(p+8,{sp:0x400,cc:0x13});cpu.tick();ck(cpu.state().sp===0x4ef&&(cpu.state().cc&15)===1,"LDS");
 cpu.start(p+11,{x:p+13,cc:0x1b});cpu.tick();ck(cpu.state().pc===p+15&&cpu.state().cc===0x1b,"JMP indexed");
 return assertions;
}
export function resetProbe(machine,fixture,{remainder,limit=260,latency=4}={}){
 const adc=adcModel({latency});let ticks=0,exceptions=[],wraps=0;const cpu=machine(fixture,{...adc,undefinedDivision(e){exceptions.push(e);if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return remainder;},afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;if((ticks&65535)===0)wraps++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 const entry=cpu.rw(0xfffe);cpu.start(entry,{cc:0xd0});let error=null,boot=null,passes=[],calls=Array(8).fill(0),returns=Array(8).fill(0),active=null,last=null;const targets=[0x93a1,0x93b1,0x93c1,0x93e4,0x93f1,0x93f8,0x9429,0x9439];
 for(let i=0;i<2000000;i++){
  const p=cpu.state().pc;last=p;const ix=targets.indexOf(p);if(ix>=0){calls[ix]++;active=ix;}if(p===0x92a1&&active!==null){returns[active]++;active=null;}
  try{cpu.tick();}catch(e){error=String(e);break;}
  if(cpu.state().pc===0x9280){
   if(cpu.state().sp!==0x4ff)throw Error("main stack");
   if(!boot)boot={...cpu.state(),baro:cpu.m[0x33],map:cpu.m[0x8b],battery:cpu.m[0x8c],coolant:cpu.m[0x90],charge:cpu.m[0x91]};
   else passes.push({state:cpu.state(),ram:Array.from(cpu.m.slice(0,0x438)),io:Array.from(cpu.m.slice(0x1000,0x1040))});
   if(passes.length===limit)break;
  }
 }
 return {entry,remainder:remainder??null,limit,latency,completed:passes.length,error:error??(passes.length===limit?null:"instruction budget"),last,boot,calls,returns,exceptions,conversions:adc.conversions.length,wraps,state:cpu.state(),snapshots:passes};
}
export function resetMatrix(machine,fixture){
 const runs=[undefined,0,0xffff,0xa55a].map(remainder=>resetProbe(machine,fixture,{remainder}));
 const [strict,...variants]=runs;
 let equalBoundaries=0;const common=Math.min(...variants.map(r=>r.completed));
 for(let i=0;i<common;i++)if(variants.slice(1).every(r=>JSON.stringify(r.snapshots[i])===JSON.stringify(variants[0].snapshots[i])))equalBoundaries++;else break;
 return {equalBoundaries,common,runs:runs.map(({snapshots,...r})=>r)};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),orig=read('../profiles/FCC_BINARY_ISR_FIXTURE.json');
if(!process.argv[2])throw Error('Usage: node tools/probe_fcc_reset.mjs <pinned Enhanced-255 image>');
const image=fs.readFileSync(process.argv[2]);
const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
const fixture={...base,chunks:[{start:0x1200,bytes:image}]};
const result=resetMatrix(machine,fixture);
console.log(JSON.stringify({blob,resetOpcodeAssertions:resetOpcodeChecks(machine,orig),...result},null,2));
if(result.runs.slice(1).some(r=>r.error)||result.equalBoundaries!==result.common)process.exitCode=2;
