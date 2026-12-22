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
export function schedulerChecks(machine,base,fixture){
 let assertions=0;const ck=(v,msg)=>{if(!v)throw Error(msg);assertions++;};
 const test=machine({...base,chunks:[...base.chunks,{start:0x6000,bytes:[0x49]}]});
 for(let a=0;a<256;a++)for(let c=0;c<2;c++){const r=test.runSlice(0x6000,0x6001,{a,cc:0x10|c});const v=((a*2)+c)&255,carry=a>=128;ck(r.a===v&&(r.cc&15)===((v===0?4:v&128?8:0)|((!!(v&128)!==carry)?2:0)|(carry?1:0)),"ROLA");}
 const cpu=machine(fixture),targets=[0x93a1,0x93b1,0x93c1,0x93e4,0x93f1,0x93f8,0x9429,0x9439];
 for(let i=0;i<8;i++)ck(cpu.rw(0x92c9+2*i)===targets[i],"table "+i);
 for(let mask=0;mask<256;mask++){
  cpu.m.fill(0,0,0x1200);cpu.m[0x150]=mask;const initial=cpu.start(0x9282,{cc:0});
  const bit=mask&-mask,expected=mask?targets[Math.log2(bit)]:0x92a1;
  let ended=false;for(let i=0;i<120;i++){if(cpu.state().pc===expected){ended=true;break;}cpu.tick();}
  ck(ended,"dispatch target "+mask);ck(cpu.m[0x150]===(mask^bit),"request clearing "+mask);
  ck(cpu.state().sp===initial.sp-(mask?2:0),"dispatch stack "+mask);
  if(mask)ck(cpu.m[initial.sp]===0xa1&&cpu.m[initial.sp-1]===0x92,"JSR return address "+mask);
 }
 return assertions;
}
export function programProbe(machine,fixture,{initialTick,latency,limit=16}){
 const adc=adcModel({latency});let ticks=initialTick,wraps=0;const cpu=machine(fixture,{...adc,afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;if((ticks&65535)===0)wraps++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 const targets=[0x93a1,0x93b1,0x93c1,0x93e4,0x93f1,0x93f8,0x9429,0x9439];const initial=cpu.start(0x9280);cpu.m[0x14f]=((initialTick>>8)+21)&255;cpu.m[0x100e]=initialTick>>8&255;cpu.m[0x100f]=initialTick&255;
 let error=null,passes=[],calls=[],req=null,last=null,passStart=ticks,passCalls=[];
 for(let i=0;i<200000;i++){
  const p=cpu.state().pc;last=cpu.state();if(p===0x9282)req=cpu.m[0x150];
  if(targets.includes(p)){const target=targets.indexOf(p);calls.push({target,mask:req,at:ticks});passCalls.push(target);}
  try{cpu.tick();}catch(e){error=String(e);break;}
  if(cpu.state().pc===0x9280){
   if(cpu.state().sp!==initial.sp)throw Error("main stack imbalance");
   const expected=req?Math.log2(req&-req):null;if(passCalls.length!==(req?1:0)||req&&passCalls[0]!==expected)throw Error("unexpected dispatch");
   passes.push({ticks:ticks-passStart,mask:req,after:cpu.m[0x150],sp:cpu.state().sp,deadline:cpu.m[0x14f],subloop:expected});passStart=ticks;passCalls=[];if(passes.length===limit)break;
  }
 }
 return {initialTick,latency,limit,completedPasses:passes.length,error:error??(passes.length===limit?null:"instruction budget"),state:cpu.state(),last,calls,passes,wraps,conversions:adc.conversions.length};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),orig=read('../profiles/FCC_BINARY_ISR_FIXTURE.json');
if(!process.argv[2])throw Error('Usage: node tools/probe_fcc_programloop.mjs <pinned Enhanced-255 image>');
const image=fs.readFileSync(process.argv[2]);
const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
const fixture={...base,chunks:[{start:0x1200,bytes:image}]};
const probes=[0,0xff00].flatMap(initialTick=>[4,16,40].map(latency=>programProbe(machine,fixture,{initialTick,latency})));
console.log(JSON.stringify({blob,schedulerAssertions:schedulerChecks(machine,orig,fixture),probes},null,2));
if(probes.some(p=>p.error))process.exitCode=2;
