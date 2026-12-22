// Reuses the existing HC11 CPU and shutdown fixture; no FDIV override. Explicit RAM stimulus is a separate conditional test, not a physical MAP trajectory.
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
const checksum=m=>[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0);
export function shutdownProbe(machine,fixture,mode,profile="strict"){
 const low=[81,147,112,56];const adc=adcModel({low});let ticks=0,keyOff=false,passes=0,events=[],saved=null,reboot=false,branch=null,boot=null,error=null,done=false,romCheck=null,seeded=false,waitSteps=0;
 const cpu=machine(fixture,{...adc,read(p,m){if(p===0x400)return (m[p]&~64)|(keyOff?64:0);return adc.read(p,m);},afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
 cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});
 for(let i=0;i<600000;i++){
  const p=cpu.state().pc;
  if(p===0x9280){
   if(reboot){boot={cells:[...cpu.m.slice(0xd,0x1a)],marker:cpu.rw(3),sp:cpu.state().sp,knock:cpu.rw(6)};done=true;break;}
   passes++; if(profile!=="strict"&&passes===2)low[0]=65; if(profile==="scopedRAM"&&passes>=2)cpu.m[0x8b]=Math.min(cpu.m[0x8b],cpu.m[0x33]-1);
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

const fixtureBase=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const ids={dtc:'538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8',composite:'81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13',c3:'3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b'};
function input(path,id){const raw=fs.readFileSync(path);if(raw.length!==60928||crypto.createHash('sha256').update(raw).digest('hex')!==ids[id])throw Error('Unexpected '+id+' image');return Array.from(raw);}
function eepromChecks(bytes){
 const fixture={...fixtureBase,chunks:[{start:0x1200,bytes:bytes.slice(0,0xb600-0x1200)},{start:0xb800,bytes:bytes.slice(0xb800-0x1200)}]};
 let checks=0,writerCases=0,drbCases=0;
 function ck(ok,msg){if(!ok)throw Error(msg);checks++;}
 for(let offset=0;offset<256;offset++)for(let [old,desired,expected] of [[255,0,3],[0,255,23],[0x55,0x51,3],[0x51,0x55,23],[0xaa,0xaa,0]]){
  let writes=[];let cpu=machine(fixture,{write(p,v,m){if(p===0x103b||p>=0xb600&&p<0xb800)writes.push([p,v]);if(p>=0xb600&&p<0xb800){m[p]=v;return true;}return false;}}),m=cpu.m;
  m[0xcf]=offset;m[0xd0]=desired;m[0x72]=1;m[0xb5]=1;m[0xb600+offset]=old;
  cpu.runSlice(0x69af,0x1200,{cc:0},true);let changed=old!==desired;
  ck(m[0x103b]===expected,"PPROG");ck(writes.filter(([p])=>p>=0xb600&&p<0xb800).every(([p,v])=>p===0xb600+offset&&v===desired),"target");
  ck(writes.filter(([p])=>p>=0xb600&&p<0xb800).length===+changed,"write count");ck(m[0xb5]===(changed?3:1),"countdown");
  ck(writes.map(([p,v])=>p===0x103b?v:"store").join()===(changed?`0,${expected-1},store,${expected}`:"0,0"),"sequence");
  if(changed){cpu.runSlice(0x69af,0x1200,{cc:0},true);ck((m[0x72]&1)===0&&m[0xb5]===1&&m[0x103b]===0,"completion");}writerCases++;
 }
 for(let off=0;off<256;off++)for(let busy=0;busy<4;busy++){
  let cpu=machine(fixture),m=cpu.m;m[0x72]=busy;m[0xd3]=off;m[0xd4]=off^255;m[0xcf]=0xaa;m[0xd0]=0xbb;
  cpu.runSlice(0x52c3,0x52db,{cc:0});ck(m[0x72]===(busy||1),"flag");ck(m[0xcf]===(busy?0xaa:off)&&m[0xd0]===(busy?0xbb:off^255),"tuple");drbCases++;
 }
 return {writerCases,drbCases,checks};
}
if(process.argv.length!==5)throw Error('Usage: node tools/probe_fcc_c4_shutdown_delta.mjs C4-DTC.bin C4-composite.bin C3.bin');
const images=[['dtc',input(process.argv[2],'dtc')],['composite',input(process.argv[3],'composite')]];
let rows=[];
for(let profile of ['strict','adcStep','scopedRAM'])for(let [name,bytes] of images)for(let mode of ['cancel','rekey','powercut','corrupt']){
 let row=shutdownProbe(machine,{...fixtureBase,chunks:[{start:0x1200,bytes}]},mode,profile);
 rows.push({profile,name,...row});
 if(profile==='scopedRAM'){
  if(!row.done||row.error)throw Error('Conditional path failed '+name+' '+mode);
  if(mode==='cancel'){if(row.saved||row.count!==0)throw Error('cancel');}
  else if(row.saved.checksum!==row.saved.independent||row.branch!==(mode!=='corrupt')||row.romCheck.actual!==row.romCheck.expected||row.boot.cells.join()!==(mode==='corrupt'?Array(13).fill(0):row.saved.cells).join())throw Error('save/restart');
 }else if(row.done||!row.error?.includes('FDIV indeterminate D @6175'))throw Error('Strict baseline changed; review rather than bypass');
}
console.log(JSON.stringify({rows,eeprom:eepromChecks(input(process.argv[4],'c3'))},null,2));
