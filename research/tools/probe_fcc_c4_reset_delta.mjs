// C4 reset delta using existing HC11 CPU. Synthetic ADC fixture copied unchanged from verify_fcc_warmboot.mjs (blob d0f8ea083a8a9ab1de4e0e6bbb6b4cacc6873125). No undefined-division override, no IRQ injection. Local input must be exact C4+DTC; no binary emitted.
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

function overlays(bytes){
 const m=new Uint8Array(65536);m.set(bytes,0x1200);
 const sum=m=>{let s=0;for(let i=0x1200;i<65536;i++)if(i<0xb600||i>=0xb800)s+=m[i];return s&255;};
 const check=()=>{m[0xff50]=(m[0xff50]+m[0xb805]-sum(m))&255;if(sum(m)!==m[0xb805])throw Error("checksum");};
 for(let a of [0x244c,0x245c,0x246c,0x247c,0x24b0,0x24c0,0x24d0,0x24e0]){if(m.slice(a,a+4).some(v=>v!==0))throw Error("sentinel");m[a]=(a+2)>>8;m[a+1]=(a+2)&255;}check();
 if(m.slice(0x1448,0x144b).join()!=="189,26,186"||m.slice(0xfef5,0xfeff).some(v=>v!==0))throw Error("Y hook");
 m.set([0x7e,0xfe,0xf5],0x1448);m.set([0xbd,0x1a,0xba,0x18,0xce,0x04,0x00,0x7e,0x14,0x4b],0xfef5);check();return Array.from(m.slice(0x1200));
}
function resetDelta(machine,adcModel,base,bytes){
 const ramSum=m=>[...m.slice(5,0x37),...m.slice(0x100,0x14e)].reduce((a,b)=>a+b,0);
 const hex=v=>v.toString(16).padStart(4,"0"),rows=[],causes={0xffd6:1,0xffd8:1,0xfff0:1,0xfff2:128,0xfff4:2,0xfff6:32,0xfff8:16,0xfffa:4,0xfffc:8,0xffe6:64};
 for(let vector of [0xfffe,...Object.keys(causes).map(Number)])for(let marker of ["validsum","AAA5","invalid"])for(let prior of [0,0x55])for(let raw of [80,196]){
  let adc=adcModel({low:[raw,147,112,56],high:[[196,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]]});let ticks=0;
  const cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...adc,afterInstruction(m,steps){adc.afterInstruction(m,steps);ticks++;m[0x100e]=ticks>>8&255;m[0x100f]=ticks&255;}});
  const m=cpu.m; m[0]=prior;for(let i=0;i<13;i++)m[0xd+i]=0x70+i;m[5]=0x35;m[6]=0x45;m[7]=0x67;m[0x120]=0x31;m[0x33]=190;let cs=marker==="validsum"?ramSum(m):marker==="AAA5"?0xaaa5:0xffff;m[3]=cs>>8;m[4]=cs&255;
  let resetType=[0xfffa,0xfffc,0xfffe].includes(vector),sp=resetType?0x4ff:0x4e0;
  if(!resetType){m[sp+8]=0x12;m[sp+9]=0x34;m[sp+10]=0x56;}
  cpu.start(cpu.rw(vector),{cc:0xd0,sp});let points={},error=null;
  for(let j=0;j<40000;j++){let s=cpu.state(),pc=s.pc;if([0x8e47,0x8ed5,0x8f06,0xe8b0,0x9280].includes(pc)&&!points[hex(pc)])points[hex(pc)]={sp:s.sp,i:!!(s.cc&16),x:s.x,y:s.y,marker:cpu.rw(3),cause:m[0],word:cpu.rw(1),baro:m[0x33],flags:m[0x466],cells:[...m.slice(0xd,0x1a)],tempFlags:m[0x1fd]};
   if(pc===0x9280)break;try{cpu.tick()}catch(e){error=String(e);break;}}
  let end=points["9280"],clear=points["8ed5"],warm=clear?.x===0x37,expectedWarm=vector===0xfffe?marker==="validsum":marker==="AAA5",expectedCause=vector===0xfffe?(expectedWarm?prior:0):expectedWarm?(prior|causes[vector]):causes[vector],trusted=vector===0xfffe&&!expectedWarm&&raw===80;
  let issues=[];if(!end||error)issues.push("boot");if(warm!==expectedWarm)issues.push("warm");if(end){if(end.sp!==0x4ff||end.i)issues.push("SP/I");if(end.cause!==expectedCause)issues.push("cause");if(end.word!==(vector===0xfffe?0:resetType?0:0x3456))issues.push("word");if(end.baro!==(trusted?202:211)||end.flags!==+trusted)issues.push("BARO");if(end.cells.join()!==(expectedWarm?Array.from({length:13},(_,i)=>0x70+i):Array(13).fill(0)).join())issues.push("cells");}
  rows.push({vector:hex(vector),marker,prior,raw,error,boot:!!end,warm,clear,end,steps:ticks,issues});
 }return rows;
}
const bytes=fs.readFileSync(process.argv[2]);if(bytes.length!==60928||crypto.createHash('sha256').update(bytes).digest('hex')!=='538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8')throw Error('exact C4+DTC input required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const candidate=overlays(bytes),before=resetDelta(machine,adcModel,base,Array.from(bytes)),after=resetDelta(machine,adcModel,base,candidate);
console.log(JSON.stringify({candidateSha256:crypto.createHash('sha256').update(Buffer.from(candidate)).digest('hex'),before,after},null,2));if(after.some(r=>r.issues.length))process.exitCode=2;
