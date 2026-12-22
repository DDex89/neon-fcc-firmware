import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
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
export function tapChecks(machine,base){
 const p=0x6000,cpu=machine({...base,chunks:[...base.chunks,{start:p,bytes:[6]}]});let n=0;
 for(let a=0;a<256;a++)for(let cc=0;cc<256;cc++){const r=cpu.runSlice(p,p+1,{a,cc});if(r.a!==a||r.cc!==((a&191)|(a&cc&64)))throw Error("TAP");n++;}
 return n;
}
const checksum=m=>[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0);
export function shutdownProbe(machine,fixture,mode,{remainder=0,strict=false}={}){
 const adc=adcModel();let ticks=0,keyOff=false,passes=0,events=[],saved=null,reboot=false,branch=null,boot=null,error=null,done=false,romCheck=null,seeded=false,waitSteps=0;
 const cpu=machine(fixture,{...adc,read(p,m){if(p===0x400)return (m[p]&~64)|(keyOff?64:0);return adc.read(p,m);},undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return strict?undefined:remainder;},afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 for(let i=0;i<600000;i++){
  const p=cpu.state().pc;
  if(p===0x9280){
   if(reboot){boot={cells:[...cpu.m.slice(0xd,0x1a)],marker:cpu.rw(3),sp:cpu.state().sp,knock:cpu.rw(6)};done=true;break;}
   passes++;
   if(passes===2&&!seeded){for(let j=0;j<13;j++)cpu.m[0xd+j]=0x70+j;seeded=true;}
   if(passes===3)keyOff=true;
   if(mode==="cancel"&&passes===6)keyOff=false;
   if(mode==="cancel"&&passes===12){done=true;break;}
  }
  if([0xfb10,0xfb30,0x56e7,0xfb8b].includes(p))events.push({p,step:i,count:cpu.m[0xb5]});
  if(p===0x5734)romCheck={actual:cpu.state().a,expected:cpu.rb(cpu.rw(0x5735))};
  if(p===0xfbb6&&!saved){
   saved={checksum:cpu.rw(3),independent:checksum(cpu.m),cells:[...cpu.m.slice(0xd,0x1a)],knock:cpu.rw(6),step:i,io:adc.writes.slice(-5),state:cpu.state()};
   if(mode==="powercut"||mode==="corrupt"){
    const retained=cpu.m.slice(0,0x400);if(mode==="corrupt")retained[0xd]^=1;
    // External power cycle: separate CPU/peripheral instance, retaining RAM only.
    const after=restart(machine,fixture,retained);return {mode,done:after.done,error:after.error,passes,events,saved,romCheck,branch:after.branch,boot:after.boot,waitSteps};
   }
  }
  if(saved&&mode==="rekey"&&++waitSteps===30){keyOff=false;reboot=true;}
  if(reboot&&p===0x8e2b)branch=cpu.state().x===0xaaa5;
  try{cpu.tick();}catch(e){error=String(e);break;}
 }
 return {mode,done,error:error??(done?null:"budget"),passes,events,saved,romCheck,branch,boot,waitSteps,count:cpu.m[0xb5],marker:cpu.rw(3)};
}
function restart(machine,fixture,retained){
 const adc=adcModel();let ticks=0,branch=null;
 const cpu=machine(fixture,{...adc,read(p,m){if(p===0x400)return m[p]&~64;return adc.read(p,m);},afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 cpu.m.set(retained);cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 for(let i=0;i<40000;i++){const p=cpu.state().pc;if(p===0x8e2b)branch=cpu.state().x===0xaaa5;if(p===0x9280)return {done:true,error:null,branch,boot:{cells:[...cpu.m.slice(0xd,0x1a)],marker:cpu.rw(3),sp:cpu.state().sp,knock:cpu.rw(6)}};try{cpu.tick();}catch(e){return {done:false,error:String(e),branch};}}
 return {done:false,error:"restart budget",branch};
}
export function shutdownChecks(machine,fixture){
 const rows=["cancel","rekey","powercut","corrupt"].map(mode=>shutdownProbe(machine,fixture,mode));let assertions=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 for(const r of rows){
  ck(r.done&&!r.error,r.mode+" complete");
  if(r.mode==="cancel"){ck(!r.saved&&!r.events.some(e=>e.p===0xfb30)&&r.count===0,"cancel resets counter, no shutdown");continue;}
  ck(r.saved.checksum===r.saved.independent,r.mode+" firmware checksum");
  ck(r.events.some(e=>e.p===0x56e7)&&r.romCheck!==null,r.mode+" ROM self test reached");
  ck(r.saved.io.map(w=>w.p).join(",")==="1026,1024,1033,1027,4141",r.mode+" final writes order");
  ck(r.saved.io.map(w=>w.v).join(",")==="164,131,64,5,64",r.mode+" final writes values");
  ck(r.branch===(r.mode!=="corrupt"),r.mode+" reset branch");
  ck(r.boot.sp===0x4ff,r.mode+" reset stack");
  ck(JSON.stringify(r.boot.cells)===JSON.stringify(r.mode==="corrupt"?Array(13).fill(0):r.saved.cells),r.mode+" adaptive cells");
  if(r.mode!=="corrupt")ck(r.boot.knock===r.saved.knock,r.mode+" knock");
 }
 return {assertions,rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json');for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
console.log(JSON.stringify({blob,tapAssertions:tapChecks(machine,read('../profiles/FCC_BINARY_ISR_FIXTURE.json')),...shutdownChecks(machine,{...base,chunks:[{start:0x1200,bytes:image}]})},null,2));

}
