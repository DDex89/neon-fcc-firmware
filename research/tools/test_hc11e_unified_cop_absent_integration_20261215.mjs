// Offline HC11E fixture: optional event source absent, finite normal execution only.
// Artificial CONFIG seed; not a target configuration, firmware change or physical test.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const rows=[],counts={state:0,clock:0};
const eq=(a,b,k='state')=>{assert.deepEqual(a,b);counts[k]++;};
const seed=Uint8Array.from({length:512},(_,i)=>(17*i+93)&255);
const regs={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
const intervals=[32768,131072,524288,2097152];
for(const [rate,phase,mode] of [[0,0,'wait'],[1,32767,'wait'],[2,0,'wait'],[3,32767,'wait'],[0,0,'running']]){
 const nominal=intervals[rate]+phase,entry=0x2000;
 const bytes=[0x86,rate,0xb7,0x10,0x39,0x86,0x42,0xb7,0x02,0x00,...(mode==='wait'?[0x3e,1]:[0x20,0xfe])];
 let epochCount=0,absolute=0,resetCount=0,irqCount=0,instructions=0,waitCycles=0,clockSamples=0,scheduler=null;
 const make=storage=>{epochCount++;return attachUnifiedOc1Admission(createUnifiedEpoch({
  configSeed:5,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,
  baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]
 },storage));};
 const initial=make(),active=()=>scheduler?scheduler.current():initial;
 const check=(end)=>{const s=active().snapshot(),p=s.router.peripheral;
  eq([s.router.now,p.timer.clock,p.spi.transport.now,p.sci.now,p.sci.tx.now,p.sci.rx.now,s.configuration.now,s.storage.now,s.storage.map.now],Array(9).fill(end),'clock');
  eq(s.cop,null);eq(s.retired,false);clockSamples++;
 };
 const cpu=machine({cpuOnly:true,chunks:[{start:entry,bytes},{start:0x9000,bytes:[1]},{start:0xfffa,bytes:[0x90,0]}]},{
  read:(p,m)=>active().read(p,m),write:(p,v,m)=>active().write(p,v,m),
  afterCycles(m,end,cost,ev){active().afterCycles(m,end,cost,ev);
   eq(end,absolute+cost,'clock');absolute+=cost;
   if(ev.kind==='cpuReset')resetCount++;
   if(ev.kind==='irq')irqCount++;
   if(mode==='wait'||end%12288===0)check(end);
  }
 });
 initial.init(cpu.m);cpu.start(entry,regs);
 scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs});
 function step(){eq(scheduler.step().kind,'instruction');instructions++;eq(resetCount,0);}
 for(let i=0;i<4;i++)step();
 eq(cpu.clock(),12,'clock');eq(cpu.m[0x200],0x42);
 const start=active().snapshot();eq(start.configuration.rate,rate);eq(start.configuration.copEnabled,false);eq(start.cop,null);
 if(mode==='wait'){
  step();eq(cpu.getPowerMode(),'wait');eq(cpu.clock(),24,'clock');
  while(cpu.clock()<nominal-1){const n=Math.min(8192,nominal-1-cpu.clock());eq(scheduler.advanceMaskedWait(n),{kind:'wait',cycles:n});waitCycles+=n;eq(resetCount,0);}
  eq(cpu.clock(),nominal-1,'clock');eq(scheduler.advanceMaskedWait(17),{kind:'wait',cycles:17});waitCycles+=17;
  eq(cpu.clock(),nominal+16,'clock');eq(cpu.getPowerMode(),'wait');
 }else{
  const target=Math.ceil((nominal+16)/3)*3;
  while(cpu.clock()<target)step();
  eq(cpu.clock(),target,'clock');eq(cpu.state().pc,entry+10);eq(cpu.getPowerMode(),'running');
 }
 check(cpu.clock());const final=active().snapshot();
 eq(epochCount,1);eq(resetCount,0);eq(irqCount,0);eq(scheduler.current(),initial);eq(scheduler.offset(),0);
 eq(cpu.m[0x200],0x42);eq(final.bytes,seed);eq(final.configuration.rate,rate);eq(final.configuration.copEnabled,false);
 eq(final.storage.pending,null);eq(final.storage.retired,false);
 rows.push({rate,phase,mode,nominal,instructions,waitCycles,elapsed:absolute,clockSamples,resets:resetCount,epochs:epochCount});
}
eq(rows.length,5);
console.log(JSON.stringify({status:'PASS',cases:rows.length,resets:rows.reduce((n,r)=>n+r.resets,0),instructions:rows.reduce((n,r)=>n+r.instructions,0),waitCycles:rows.reduce((n,r)=>n+r.waitCycles,0),elapsed:rows.reduce((n,r)=>n+r.elapsed,0),clockSamples:rows.reduce((n,r)=>n+r.clockSamples,0),counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
