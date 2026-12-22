import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine,instructionCycles} from './verify_fcc_binary_isr.mjs';
// Peripheral transitions at instruction boundaries, not bus-cycle microcode.
export function timedPeripheral(){
 let clock=0,tcnt=0,phase=0,div=1,locked=false,requested=null,pending=null,adcStart=null,wraps=0;
 const histogram={},conversions=[],early=[],aborts=[],prescale=[],writes=[];
 const low=[81,147,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]];
 return {histogram,conversions,early,aborts,prescale,writes,stats:()=>({clock,tcnt,div,phase,wraps}),read(p,m){
  if(p>=0x1031&&p<=0x1034&&pending&&p-0x1031>=pending.done&&early.length<100)early.push({clock,p,done:pending.done,control:pending.control,age:clock-pending.start});
 },write(p,v,m){
  if(p===0x1024){requested=v;return true;}
  if(p===0x1030){if(v&~0x17)throw Error("unmodeled ADCTL "+v.toString(16));const mux=m[0x400]&3,channels=[...low,...high[mux]];adcStart={control:v,mux,values:v&16?channels.slice(v&4,(v&4)+4):Array(4).fill(channels[v&7])};m[p]=v;return true;}
  return false;
 },afterCycles(m,end,cost,ev){
  if(end!==clock+cost)throw Error("noncontiguous clock");clock=end;
  if(ev.kind==="instruction"){const k=(ev.page?ev.page.toString(16)+":":"")+ev.op.toString(16);const row=histogram[k]??={count:0,cycles:0};row.count++;row.cycles+=cost;}
  phase+=cost;const inc=Math.floor(phase/div);phase%=div;
  if(tcnt+inc>65535){wraps+=Math.floor((tcnt+inc)/65536);m[0x1025]|=128;}tcnt=(tcnt+inc)&65535;m[0x100e]=tcnt>>8;m[0x100f]=tcnt&255;
  if(requested!==null){const old=div;if(!locked&&clock<=64){div=[1,4,8,16][requested&3];locked=true;phase=0;prescale.push({clock,old,div});}m[0x1024]=(requested&252)|[1,4,8,16].indexOf(div);requested=null;}
  if(pending){while(pending.done<4&&clock>=pending.start+32*(pending.done+1)){m[0x1031+pending.done]=pending.values[pending.done];pending.done++;}
   if(pending.done===4){m[0x1030]=pending.control|128;conversions.push({control:pending.control,mux:pending.mux,start:pending.start,finish:pending.start+128,observed:clock});pending=null;}}
  if(adcStart){if(pending)aborts.push({clock,control:pending.control,done:pending.done});pending={...adcStart,start:clock,done:0};m[0x1030]=adcStart.control;adcStart=null;}
 }};
}
export function timingChecks(machine,base,instructionCycles){
 let assertions=0;const ck=(v,msg)=>{if(!v)throw Error(msg);assertions++;};
 const expected=[[0,1,2],[0,2,41],[0,3,41],[0,0x3d,10],[0,0x3b,12],[0,0x39,5],[0,0x8d,6],[0,0xbd,6],[0,0xad,6],[0x18,0xad,7],[0,0x86,2],[0,0x96,3],[0,0xa6,4],[0,0xb6,4],[0x18,0xa6,5],[0,0xcc,3],[0,0xdc,4],[0,0xec,5],[0,0xfc,5],[0x18,0xed,6],[0,0xc3,4],[0,0xd3,5],[0,0xe3,6],[0,0xf3,6],[0x18,0xe3,7],[0x1a,0x93,6],[0xcd,0xee,6],[0x1a,0xee,6],[0,0x12,6],[0,0x1e,7],[0x18,0x1e,8],[0,0x26,3],[0x18,0x3c,5],[0x18,0x38,6],[0,0x6d,6],[0,0x8e,3]];
 for(const [pg,op,c] of expected)ck(instructionCycles(pg,op)===c,"opcode cycles");
 const p=0x6000,cpu=machine({...base,chunks:[...base.chunks,{start:p,bytes:[1,0x0f,0x0e,0x86,3,0xc6,7,0x3d,1]},{start:0x6100,bytes:[0x3b]},{start:0xfff2,bytes:[0x61,0]}]});
 cpu.start(p,{cc:0});cpu.tick();ck(cpu.clock()===2,"NOP");cpu.tick();ck(cpu.clock()===4&&!cpu.enterInterrupt(0xfff2)&&cpu.clock()===4,"masked no cost");cpu.tick();ck(cpu.clock()===6,"CLI");ck(cpu.enterInterrupt(0xfff2)&&cpu.clock()===18,"entry cost");cpu.tick();ck(cpu.clock()===30&&cpu.state().pc===p+3,"RTI");cpu.tick();cpu.tick();cpu.tick();ck(cpu.clock()===44&&cpu.state().b===21,"MUL total");
 const dev=timedPeripheral(),m=new Uint8Array(65536);let e=0;const advance=n=>dev.afterCycles(m,e+=n,n,{kind:"irq"});
 dev.write(0x1024,0x11,m);advance(4);ck(dev.stats().div===4&&dev.stats().tcnt===4,"prescale setup");
 dev.write(0x1024,0x13,m);advance(4);ck(dev.stats().div===4&&m[0x1024]===0x11,"prescale locked");
 m.set([1,2,3,4],0x1031);dev.write(0x1030,0x10,m);advance(2);ck(m[0x1030]===0x10&&m[0x1031]===1,"ADC start");
 advance(31);ck(m[0x1031]===1,"not early");advance(1);ck(m[0x1031]===81&&m[0x1032]===2,"ADR1");
 advance(32);ck(m[0x1032]===147&&m[0x1033]===3,"ADR2");advance(32);ck(m[0x1033]===112&&m[0x1034]===4,"ADR3");advance(32);ck(m[0x1034]===56&&m[0x1030]===0x90,"ADR4 CCF");
 advance(4*65536);ck(dev.stats().wraps===1&&(m[0x1025]&128),"TCNT wrap flag");
 return assertions;
}
export function timingProbe(machine,fixture,limit=16){
 const dev=timedPeripheral(),cpu=machine(fixture,{...dev,undefinedDivision(e){if(e.loc===0x6175&&e.op===3&&e.divisor>0&&e.dividend>=e.divisor)return 0;}});
 cpu.m[3]=cpu.m[4]=255;cpu.start(cpu.rw(0xfffe),{cc:0xd0});let boot=null,passes=[],error=null,last=null,previous=null,work=null;
 for(let i=0;i<400000;i++){
  const p=cpu.state().pc;last=p;
  if(p===0x92c2&&work===null)work=cpu.clock();
  if(p===0x9280){const now=cpu.clock();if(!boot)boot={cycles:now,steps:cpu.state().steps,baro:cpu.m[0x33],map:cpu.m[0x8b],battery:cpu.m[0x8c],tcnt:dev.stats().tcnt};else passes.push({cycles:now-previous,workCycles:work===null?null:work-previous,tcnt:dev.stats().tcnt});previous=now;work=null;if(passes.length===limit)break;}
  try{cpu.tick()}catch(e){error=String(e);break;}
 }
 return {limit,boot,passes,error:error??(passes.length===limit?null:"budget"),last,state:cpu.state(),stats:dev.stats(),histogram:dev.histogram,prescale:dev.prescale,conversionCount:dev.conversions.length,early:dev.early,aborts:dev.aborts};
}
const image=fs.readFileSync(process.argv[2]);const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected image');
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json');for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(image[ch.start-0x1200+i]!==ch.bytes[i])throw Error('Fixture mismatch');
const result=timingProbe(machine,{...base,chunks:[{start:0x1200,bytes:image}]});console.log(JSON.stringify({blob,timingAssertions:timingChecks(machine,read('../profiles/FCC_BINARY_ISR_FIXTURE.json'),instructionCycles),...result},null,2));if(result.error)process.exitCode=2;
