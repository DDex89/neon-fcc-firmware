// Group06: offline synthetic masked-WAIT scheduler rate propagation only.
// No target ROM, hardware, running-loop timing or generalized IRQ arbitration.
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
const rates=[32768,131072,524288,2097152];
let instructions=0,waitCycles=0,elapsed=0;
for(const rate of [1,2,3])for(const phase of [0,32767])for(const serviced of [false,true]){
 const bytes=[],fresh=[0x86,0x42,0xb7,0x02,0x00,1];
 const set=(p,v)=>bytes.push(0x86,v,0xb7,p>>8,p&255);
 set(0x1039,rate);
 if(serviced){set(0x103a,0x55);set(0x103a,0xaa);}
 bytes.push(0x3e,1);
 const serviceAt=serviced?18:0,waitAt=serviceAt+(serviced?12:18);
 const interval=rates[rate]+phase,due=serviceAt+interval;
 let epochCount=0,absolute=0,resetCount=0,irqCount=0,scheduler=null;
 const make=storage=>{epochCount++;return attachUnifiedOc1Admission(createUnifiedEpoch({
  configSeed:1,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,
  baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]
 },storage));};
 const initial=make(),active=()=>scheduler?scheduler.current():initial;
 const cpu=machine({cpuOnly:true,chunks:[{start:0x2000,bytes},{start:0x9000,bytes:fresh},{start:0xfffa,bytes:[0x90,0]}]},{
  read:(p,m)=>active().read(p,m),write:(p,v,m)=>active().write(p,v,m),
  afterCycles(m,end,cost,ev){
   active().afterCycles(m,end,cost,ev);
   const s=active().snapshot(),r=s.router.peripheral;
   eq([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end),'clock');
   eq((scheduler?.offset()??0)+end,absolute+cost,'clock');absolute+=cost;
   if(ev.kind==='cpuReset'){resetCount++;eq([ev.cause,ev.vector,end],['cop',0xfffa,3]);}
   if(ev.kind==='irq')irqCount++;
  }
 });
 initial.init(cpu.m);cpu.start(0x2000,regs);
 scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs});
 let n=0;
 while(cpu.getPowerMode()==='running'&&n<8){eq(scheduler.step().kind,'instruction');n++;instructions++;}
 eq(cpu.getPowerMode(),'wait');eq(n,serviced?7:3);eq(cpu.clock(),waitAt,'clock');
 const before=active().snapshot();
 eq(before.configuration.rate,rate);eq(before.cop.deadline,due);eq(before.cop.services,serviced?[serviceAt]:[]);
 eq(before.cop.event,null);eq(resetCount,0);eq(epochCount,1);
 let waits=0;
 while(cpu.clock()<due-1){
  const k=Math.min(8192,due-1-cpu.clock()),start=cpu.clock();
  const r=scheduler.advanceMaskedWait(k);
  eq(r,{kind:'wait',cycles:k});eq(cpu.clock(),start+k,'clock');
  eq(active().snapshot().cop.event,null);eq(resetCount,0);waits++;waitCycles+=k;
 }
 eq(cpu.clock(),due-1,'clock');eq(cpu.m[0x200],0);
 const r=scheduler.advanceMaskedWait(8192);waitCycles++;
 eq(r.kind,'reset');eq(r.event,{cause:'cop',at:due,observed:due});eq(r.cut,due);eq(r.absolute,due);
 eq(scheduler.offset(),due,'clock');eq(cpu.clock(),3,'clock');eq(cpu.state().pc,0x9000);
 eq(cpu.getPowerMode(),'running');eq(resetCount,1);eq(irqCount,0);eq(epochCount,2);
 const old=r.old.snapshot(),next=active().snapshot();
 eq(old.retired,true);eq(old.configuration.rate,rate);eq(old.cop.now,due,'clock');
 eq(old.cop.deadline,due);eq(old.cop.services,serviced?[serviceAt]:[]);
 eq(next.configuration.rate,0);eq(next.cop.deadline,rates[0]+phase);eq(next.cop.services,[]);eq(next.cop.event,null);
 eq(next.router.peripheral.adc.configured,false);eq(next.bytes,seed);
 guard(()=>r.old.admit(cpu),/inactive/);guard(()=>r.old.afterCycles(cpu.m,0,0,{}),/inactive/);
 for(let i=0;i<2;i++){eq(scheduler.step().kind,'instruction');instructions++;}
 eq(cpu.m[0x200],0x42);eq(cpu.clock(),9,'clock');eq(absolute,due+9,'clock');
 eq(r.old.snapshot(),old);eq(resetCount,1);eq(irqCount,0);
 elapsed+=absolute;rows.push({rate,phase,serviced,interval,serviceAt,waitAt,due,cut:r.cut,waits,waitCycles:due-waitAt,absolute});
}
eq(rows.length,12);
console.log(JSON.stringify({status:'PASS',cases:rows.length,resets:rows.length,instructions,waitCycles,elapsed,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
