// Observe a CCF-stuck-low fault on each O2 ADC conversion. Existing CPU/timer model.
// CCF read fault only; no COP reset injected. 163840 E observation window is a
// conservative nominal bound for OPTION.B9 CR01 at 2MHz, not device qualification.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
function stallADC(machine,irqDevice,pendingVector,base,bytes,{conversion,accept}){
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true});let cpu,writes=0,stallStart=null,feed=[],irqs=0,firstPoll=null,lastFeed=null,active=false,afterStallWrites=0,lastPC=null,error=null;
 cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...dev,read(p,m){dev.read(p,m);if(p===0x1030&&writes===conversion)return m[p]&127;},write(p,v,m){if(p===0x1030){writes++;if(writes===conversion)stallStart=cpu.clock();}if(p===0x103a){feed.push({v,cycle:cpu.clock()});if(stallStart!==null)afterStallWrites++;if(v===170&&feed.at(-2)?.v===85)lastFeed=cpu.clock();}return dev.write(p,v,m);}});
 let m=cpu.m;dev.init(m);dev.write(0x1024,1,m);m[0x1022]=0x80;m[0x1016]=0;m[0x1017]=20;m[0x113]=m[0x114]=0x84;m[0x8c]=255;m[0x4fe]=3;m[0x4ff]=0;
 cpu.start(0x97d9,{sp:0x4fd,cc:0xc0});
 let count=0;
 for(;count<350000;count++){
  let s=cpu.state(),p=s.pc;if(p===0x300)break;
  if(stallStart!==null&&[0x97e7,0x9800,0x983d,0x9850].includes(p)){firstPoll??=p;lastPC=p;}
  if(stallStart!==null&&cpu.clock()-stallStart>163840&&!active)break;
  if(p===0x9831)m[0xf0]|=8;if(p===0x9878)m[0xf0]&=~8;
  if(active&&s.sp===active.sp&&s.pc===active.pc)active=false;
  let vec=accept?pendingVector(m,s.cc):null;
  if(vec!==null){if(active||vec!==0xffe8){error="unexpected IRQ";break;}active={sp:s.sp,pc:s.pc};irqs++;dev.begin(s.cc);cpu.enterInterrupt(vec);continue;}
  try{dev.begin(s.cc);cpu.tick()}catch(e){error=String(e);break;}
 }
 return {conversion,accept,error,steps:count,firstPoll:firstPoll?.toString(16),lastPC:lastPC?.toString(16),elapsed:cpu.clock()-stallStart,writes,afterStallWrites,lastFeed,feedCount:feed.length,irqs,returned:cpu.state().pc===0x300,pc:cpu.state().pc.toString(16),conversions:dev.conversions.length};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const rows=[];for(let conversion of [1,2,3,4])for(let accept of [false,true])rows.push(stallADC(machine,irqDevice,pendingVector,base,bytes,{conversion,accept}));
for(const r of rows){if(r.error||r.returned||r.elapsed<=163840||r.afterStallWrites||r.writes!==r.conversion||r.firstPoll!==['97e7','9800','983d','9850'][r.conversion-1]||(r.accept&&!r.irqs))throw Error(JSON.stringify(r));}
console.log(JSON.stringify(rows,null,2));
