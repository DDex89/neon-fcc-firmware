// Group06 offline synthetic running-CPU scheduler rate qualification.
// No stock ROM, hardware, or changes to existing model.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,clock:0,guard:0},rows=[];
const eq=(a,b,k='state')=>{assert.deepEqual(a,b);counts[k]++};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guard++};
const seed=Uint8Array.from({length:512},(_,i)=>(17*i+93)&255);
const regs={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
const intervals=[32768,131072,524288,2097152];
let instructions=0,elapsed=0,clockSamples=0;
for(const rate of [1,2,3])for(const phase of [0,1]){
 const deadline=intervals[rate]+phase,cut=Math.ceil(deadline/3)*3;
 const loopSteps=(cut-6)/3,entry=0x2000,loop=entry+5;
 const bytes=[0x86,rate,0xb7,0x10,0x39,0x20,0xfe];
 const fresh=[0x86,0x42,0xb7,0x02,0x00,1];
 let epochCount=0,absolute=0,resetCount=0,irqCount=0,scheduler=null,preReset=null;
 const make=storage=>{epochCount++;return attachUnifiedOc1Admission(createUnifiedEpoch({
  configSeed:1,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,
  baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]
 },storage));};
 const initial=make(),active=()=>scheduler?scheduler.current():initial;
 const cpu=machine({cpuOnly:true,chunks:[{start:entry,bytes},{start:0x9000,bytes:fresh},{start:0xfffa,bytes:[0x90,0]}]},{
  read:(p,m)=>active().read(p,m),write:(p,v,m)=>active().write(p,v,m),
  afterCycles(m,end,cost,ev){
   active().afterCycles(m,end,cost,ev);
   eq((scheduler?.offset()??0)+end,absolute+cost,'clock');absolute+=cost;
   if(end===6&&epochCount===1||epochCount===1&&(end%12288===0||end===cut)||ev.kind==='cpuReset'){
    const s=active().snapshot(),r=s.router.peripheral;
    eq([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end),'clock');clockSamples++;
    if(epochCount===1){eq(s.cop.event,end===cut?{cause:'cop',at:deadline,observed:cut}:null);if(end===cut)preReset=s;}
   }
   if(ev.kind==='cpuReset'){resetCount++;eq([ev.cause,ev.vector,end],['cop',0xfffa,3]);}
   if(ev.kind==='irq')irqCount++;
  }
 });
 initial.init(cpu.m);cpu.start(entry,regs);
 scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs});
 for(let i=0;i<2;i++){eq(scheduler.step().kind,'instruction');instructions++;}
 eq(cpu.state().pc,loop);eq(cpu.clock(),6,'clock');
 const before=active().snapshot();
 eq(before.configuration.rate,rate);eq(before.cop.deadline,deadline);eq(before.cop.services,[]);
 eq(before.cop.event,null);eq(resetCount,0);eq(epochCount,1);
 for(let i=1;i<loopSteps;i++){
  eq(scheduler.step().kind,'instruction');instructions++;
  eq(cpu.clock(),6+3*i,'clock');
  if(i%4096===0){eq(cpu.state().pc,loop);eq(resetCount,0);eq(cpu.getPowerMode(),'running');}
 }
 eq(cpu.clock(),cut-3,'clock');eq(cpu.state().pc,loop);eq(resetCount,0);eq(cpu.m[0x200],0);
 const r=scheduler.step();instructions++;
 eq(r.kind,'reset');eq(r.event,{cause:'cop',at:deadline,observed:cut});eq(r.cut,cut);eq(r.absolute,cut);
 eq(scheduler.offset(),cut,'clock');eq(cpu.clock(),3,'clock');eq(cpu.state().pc,0x9000);
 eq(cpu.getPowerMode(),'running');eq(resetCount,1);eq(irqCount,0);eq(epochCount,2);
 const old=r.old.snapshot(),next=active().snapshot();
 eq(old.retired,true);eq(old.configuration.rate,rate);eq(old.cop.now,cut,'clock');
 eq(old.cop.deadline,deadline);eq(old.cop.services,[]);eq(preReset.cop,old.cop);
 eq(next.configuration.rate,0);eq(next.cop.deadline,intervals[0]+phase);eq(next.cop.services,[]);eq(next.cop.event,null);
 eq(next.router.peripheral.adc.configured,false);eq(next.bytes,seed);
 guard(()=>r.old.admit(cpu),/inactive/);guard(()=>r.old.afterCycles(cpu.m,0,0,{}),/inactive/);
 for(let i=0;i<2;i++){eq(scheduler.step().kind,'instruction');instructions++;}
 eq(cpu.m[0x200],0x42);eq(cpu.clock(),9,'clock');eq(absolute,cut+9,'clock');
 eq(r.old.snapshot(),old);eq(resetCount,1);eq(irqCount,0);
 elapsed+=absolute;rows.push({rate,phase,deadline,cut:r.cut,delay:r.cut-deadline,loopSteps,instructions:loopSteps+4,absolute});
}
eq(rows.length,6);
console.log(JSON.stringify({status:'PASS',cases:rows.length,resets:rows.length,instructions,elapsed,clockSamples,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
