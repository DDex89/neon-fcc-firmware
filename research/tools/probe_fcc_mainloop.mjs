import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
export function adcModel({latency=4,low=[81,147,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]]}={}){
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
export function contextChecks(machine,base){
 const fixture={...base,chunks:[...base.chunks,{start:0x6000,bytes:[0x86,0x42,0x36,0x0f,0x0e,0x32,0x01]},{start:0x6100,bytes:[0x86,0x99,0x0e,0x3b]},{start:0x6200,bytes:[0xc6,0x77,0x3b]},{start:0xfff2,bytes:[0x61,0,0x62,0]}]};
 const cpu=machine(fixture);let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 const same=(a,b)=>["a","b","x","y","sp","pc","cc"].every(k=>a[k]===b[k]);
 cpu.start(0x6000,{a:0x12,b:0x34,x:0x9876,y:0xabcd,sp:0x4ef,cc:0x81});
 cpu.tick();cpu.tick();cpu.tick();const masked=cpu.state();ck(!cpu.enterInterrupt(0xfff2)&&same(cpu.state(),masked),"SEI masks IRQ");
 cpu.tick();const outer=cpu.state();ck(cpu.enterInterrupt(0xfff2),"CLI permits IRQ");ck(cpu.state().sp===outer.sp-9&&cpu.state().pc===0x6100,"IRQ frame");
 ck(cpu.m[outer.sp]===0x05&&cpu.m[outer.sp-1]===0x60,"saved PC bytes");ck(!cpu.enterInterrupt(0xfff4),"I set on IRQ");
 cpu.tick();cpu.tick();const inner=cpu.state();ck(cpu.enterInterrupt(0xfff4),"nested IRQ after CLI");cpu.tick();cpu.tick();ck(same(cpu.state(),inner),"nested RTI restores context");
 cpu.tick();ck(same(cpu.state(),outer),"outer RTI restores context");cpu.tick();ck(cpu.state().a===0x42&&cpu.state().sp===0x4ef,"foreground stack survived");cpu.tick();ck(cpu.state().pc===0x6007,"foreground resumes");
 return assertions;
}
export function adcChecks(machine,base){
 const fixture={...base,chunks:[...base.chunks,{start:0x6000,bytes:[0x86,0x10,0xb7,0x10,0x30,0x01,0x01,0x01,0x01,0x86,0x14,0xb7,0x10,0x30,0x01,0x01,0x01,0x01]}]};
 let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 for(let mux=0;mux<4;mux++){
  const adc=adcModel(),cpu=machine(fixture,adc);cpu.m[0x400]=mux;cpu.m.set([1,2,3,4],0x1031);cpu.start(0x6000);
  cpu.tick();cpu.tick();ck(cpu.m[0x1030]===0x10&&cpu.m[0x1031]===1,"start clears CCF; old ADR retained");
  for(let i=0;i<3;i++)cpu.tick();ck(cpu.m[0x1030]===0x10,"no premature CCF");cpu.tick();ck(cpu.m[0x1030]===0x90&&cpu.m[0x1032]===147,"group 0 complete");
  cpu.tick();cpu.tick();ck(cpu.m[0x1030]===0x14,"next conversion clears CCF");for(let i=0;i<4;i++)cpu.tick();
  ck(cpu.m[0x1030]===0x94&&cpu.m[0x1031]===[32,45,61,17][mux]&&adc.conversions.length===2,"group 1 mux complete");
 }
 return assertions;
}
export function mainProbe(machine,fixture,latency){
 const adc=adcModel({latency}),cpu=machine(fixture,adc);cpu.start(0x92d9); // no RESET; direct entry with synthetic zero RAM
 let error=null,trace=[],last=null;
 for(let i=0;i<2500;i++){
  last=cpu.state();trace.push(last.pc);
  try{cpu.tick();}catch(e){error=String(e);break;}
  if(cpu.state().pc===0x93a0){error="reached final RTS, no caller";break;}
 }
 return {latency,error:error??"instruction budget",state:cpu.state(),last,tail:trace.slice(-12),conversions:adc.conversions,adcReads:adc.reads.slice(-20),ioWrites:adc.writes.slice(-35),uniquePCs:new Set(trace).size,reachedBattery:trace.includes(0xe229),reachedTPS:trace.includes(0xe258),passedTPS:trace.includes(0xe27b)};
}
export function extraChecks(machine,base){
 let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 function test(code,init={},mem={}){const p=0x6000,cpu=machine({...base,chunks:[...base.chunks,{start:p,bytes:code}]});for(const [k,v] of Object.entries(mem))cpu.m[Number(k)]=v;return {r:cpu.runSlice(p,p+code.length,init),m:cpu.m};}
 for(let old=0;old<256;old++)for(let c=0;c<2;c++){
  let q=test([0x43],{a:old,cc:0x10|c});let v=old^255;ck(q.r.a===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|1),"COMA");
  q=test([0x5d],{b:old,cc:0x13});ck(q.r.b===old&&(q.r.cc&15)===(old===0?4:old&128?8:0),"TSTB");
  q=test([0x54],{b:old,cc:0x10|c});v=old>>>1;ck(q.r.b===v&&(q.r.cc&15)===((v===0?4:0)|(old&1?3:0)),"LSRB");
  q=test([0x6c,1],{x:0x200,cc:0x10|c},{513:old});v=(old+1)&255;ck(q.m[513]===v&&(q.r.cc&15)===((v===0?4:v&128?8:0)|(old===127?2:0)|c),"INC indexed");
 }
 for(const op of [0xa1,0xe1])for(const a of [0,1,127,128,255])for(const b of [0,1,127,128,255]){
  const q=test([0x18,op,1],{a,b:a,x:0x300,y:0x200,cc:0x10},{513:b,769:b^255});const v=(a-b)&255;ck(q.r.a===a&&q.r.b===a&&(q.r.cc&15)===((v===0?4:v&128?8:0)|(a<b?1:0)|(((a^b)&(a^v)&128)?2:0)),"CMP Y");
 }
 for(const val of [0,1,0x7fff,0x8000,0xffff])for(const prefix of [[],[0x18]])for(const [op,operands,addr] of [[0xdf,[0x20],0x20],[0xff,[2,0],0x200],[0xef,[1],0x201]]){
  // Indexed STX/STY uses its own index, so test a safe fixed RAM index separately.
  if(op===0xef&&val!==1)continue;
  const index=op===0xef?1:val,p=op===0xef?2:addr,q=test([...prefix,op,...operands],{x:prefix.length?0x300:index,y:prefix.length?index:0x300,cc:0x13});
  ck(q.m[p]===index>>8&&q.m[p+1]===(index&255)&&(q.r.cc&15)===((index===0?4:index&0x8000?8:0)|1),"STX/STY");
 }
 // Branch over the callee after return; test both forward and backward relative offsets.
 for(const code of [[0x8d,2,0x20,3,0x86,0x42,0x39],[0xad,4,0x20,3,0x86,0x42,0x39],[0x20,3,0x86,0x42,0x39,0x8d,0xfb]]){
  const q=test(code,{x:0x6000});ck(q.r.a===0x42,"BSR/JSR returns and stack balanced");
 }
 return assertions;
}
export function mainCallProbe(machine,fixture,latency){
 const adc=adcModel({latency}),cpu=machine(fixture,adc);const initial=cpu.start(0x9280);const visited=new Set();let error=null,completed=false;
 for(let i=0;i<30000;i++){
  visited.add(cpu.state().pc);
  try{cpu.tick();}catch(e){error=String(e);break;}
  if(cpu.state().pc===0x9282){completed=true;break;}
 }
 const state=cpu.state(),stackRestored=state.sp===initial.sp;
 return {latency,completed,stackRestored,error:completed?error:error??"instruction budget",state,uniquePCs:visited.size,conversions:adc.conversions,earlyResultReads:adc.reads.filter(r=>r.busy&&r.p>=0x1031),watchdogWrites:adc.writes.filter(w=>w.p===0x103a)};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),orig=read('../profiles/FCC_BINARY_ISR_FIXTURE.json');
if(!process.argv[2])throw Error('Usage: node tools/probe_fcc_mainloop.mjs <pinned Enhanced-255 image>');
const image=fs.readFileSync(process.argv[2]);
const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
const fixture={...base,chunks:[{start:0x1200,bytes:image}]};
console.log(JSON.stringify({blob,context:contextChecks(machine,orig),adc:adcChecks(machine,orig),extraOpcodeAssertions:extraChecks(machine,orig),mainCall:[4,16,40].map(n=>mainCallProbe(machine,fixture,n))},null,2));
