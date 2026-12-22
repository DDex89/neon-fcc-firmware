// Actual accepted OC1 during selected O2LoadTestSample paths; existing timed device.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice,pendingVector} from './probe_fcc_audited_timing.mjs';
function sampleIRQ(machine,irqDevice,pendingVector,base,bytes,opt){
 const {phase,ack,request,drb,accept}=opt;
 let cpu,active=null,entries=[],changes=[],error=null,minSP=0x4ff,steps=0;
 const dev=irqDevice([],{timerOrder:"clearWins",wordBus:true});
 const inspect=m=>[...m.slice(0xf4,0xf9),m[0x10c],m[0x1030]&0x7f,m[0x400]&3];
 cpu=machine({...base,chunks:[{start:0x1200,bytes}]},{...dev});
 let m=cpu.m;dev.init(m);dev.write(0x1024,1,m);m[0x1022]=0x80;m[0x1016]=phase>>8;m[0x1017]=phase&255;m[0x113]=m[0x114]=0x84;m[0x8c]=255;m[0x10c]=0x99;m.set([0xa1,0xb2,0xc3,0xd4,0xe5],0xf4);m[0xea]=request;m[0xd5]=drb?0x80:0;m[0x102e]=drb?0x20:0;m[0x102f]=0xf4;
 m[0x4fe]=3;m[0x4ff]=0;cpu.start(0x97d9,{sp:0x4fd,cc:0xc0});
 for(;steps<250000;steps++){
  let s=cpu.state(),p=s.pc;minSP=Math.min(minSP,s.sp);
  if(active&&s.sp===active.s.sp&&p===active.s.pc){
   let after=inspect(m),before=active.before;
   let regOK=["a","b","x","y","cc","sp","pc"].every(k=>s[k]===active.s[k]);
   if(!regOK||after.join()!==before.join())changes.push({pc:p.toString(16),before,after,regOK});
   active=null;
  }
  if(p===0x300)break;
  if(!active&&ack){if(p===0x9831)m[0xf0]|=8;if(p===0x9878)m[0xf0]&=~8;}
  let vec=accept?pendingVector(m,s.cc):null;
  if(vec!==null){if(active||vec!==0xffe8){error="unexpected IRQ "+vec.toString(16);break;}active={s,before:inspect(m)};entries.push({pc:p.toString(16),cycle:cpu.clock(),adctl:m[0x1030],sp:s.sp});dev.begin(s.cc);cpu.enterInterrupt(vec);continue;}
  try{dev.begin(s.cc);cpu.tick()}catch(e){error=String(e);break;}
 }
 return {...opt,error,done:cpu.state().pc===0x300,steps,cycles:cpu.clock(),minSP,entries,changes,result:inspect(m),conv:dev.conversions.length,early:dev.early.length,aborts:dev.aborts.length};
}
const bytes=Array.from(fs.readFileSync(process.argv[2]));if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite image required');const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const rows=[];for(let ack of [true,false])for(let request of [0,0x40])for(let drb of [false,true]){rows.push(sampleIRQ(machine,irqDevice,pendingVector,base,bytes,{phase:1,ack,request,drb,accept:false}));for(let phase of [1,20,60,100,300,900])rows.push(sampleIRQ(machine,irqDevice,pendingVector,base,bytes,{phase,ack,request,drb,accept:true}));}
const irq=rows.reduce((n,r)=>n+r.entries.length,0);
for(const r of rows){if(r.error||!r.done||r.changes.length||r.conv!==4||r.early||r.aborts||r.result.join()!=='112,112,89,89,229,147,20,1'||(r.accept&&!r.entries.length)||(!r.accept&&r.entries.length))throw Error(JSON.stringify(r));}
if(irq!==1248)throw Error('selected IRQ count drift '+irq);
console.log(JSON.stringify(rows,null,2));
