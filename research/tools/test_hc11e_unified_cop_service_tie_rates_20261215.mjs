// Offline synthetic HC11E instruction-retirement test; rates 1–3; phase zero only.
// No stock ROM, physical ECU, or firmware changes.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,clock:0,guard:0},rows=[];
const eq=(a,b,k='state')=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guard++;};
const seed=Uint8Array.from({length:512},(_,i)=>(17*i+93)&255);
const regs={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
for(const rate of [1,2,3])for(const delta of [-1,0,1]){
 const phase=0;
 const interval=[32768,131072,524288,2097152][rate]+phase,serviceEnd=interval+delta,serviceStart=serviceEnd-4,entry=0x2000;
 // Compact arithmetic loop used only as a deterministic synthetic cycle workload.
 const bytes=[0x86,rate,0xb7,0x10,0x39,0x86,0x55,0xb7,0x10,0x3a];
 let pad=serviceStart-14,padSteps=0;
 // LDY immediate: 4 cycles. LDX/IDIV/DEY/BNE: 3+41+4+3 per iteration.
 let loops=Math.floor((pad-4)/51);
 if(pad-4-51*loops===1)loops--;
 eq(loops>0&&loops<=65535,true);
 bytes.push(0x18,0xce,loops>>8,loops&255,0xce,0,1,2,0x18,9,0x26,0xf8);
 pad-=4+51*loops;padSteps=1+4*loops;
 if(pad%2){bytes.push(8);pad-=3;padSteps++;}
 for(let i=0;i<pad/2;i++){bytes.push(1);padSteps++;}
 bytes.push(0x86,0xaa);
 const storePC=entry+bytes.length;bytes.push(0xb7,0x10,0x3a,0x3e,1);
 const due=delta===-1?serviceEnd+interval:interval,cut=delta===-1?due:serviceEnd;
 let scheduler=null,epochCount=0,absolute=0,resets=0,irqs=0,instructions=0,waitCycles=0,samples=0;
 let preReset=null,writeRecords=[];
 const make=storage=>{epochCount++;return attachUnifiedOc1Admission(createUnifiedEpoch({
  configSeed:1,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,
  baudPolicy:'summary',sample:85,replies:{driver:[],link:[]},readyScripts:[]
 },storage));};
 const initial=make(),active=()=>scheduler?scheduler.current():initial;
 const cpu=machine({cpuOnly:true,chunks:[{start:entry,bytes},{start:0x9000,bytes:[0x86,0x42,0xb7,0x02,0,1]},{start:0xfffa,bytes:[0x90,0]}]},{
  read:(p,m)=>active().read(p,m),
  write(p,v,m){if(p===0x103a)writeRecords.push({value:v,at:cpu.clock()});return active().write(p,v,m);},
  afterCycles(m,end,cost,ev){active().afterCycles(m,end,cost,ev);
   eq((scheduler?.offset()??0)+end,absolute+cost,'clock');absolute+=cost;
   if(end%8192===0||end===serviceEnd||end===cut||ev.kind==='wait'||ev.kind==='cpuReset'){
    const s=active().snapshot(),p=s.router.peripheral;
    eq([s.router.now,p.timer.clock,p.spi.transport.now,p.sci.now,p.sci.tx.now,p.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end),'clock');samples++;
    if(epochCount===1&&end===cut)preReset=s;
   }
   if(ev.kind==='cpuReset'){resets++;eq([ev.cause,ev.vector,end],['cop',0xfffa,3]);}
   if(ev.kind==='irq')irqs++;
  }
 });
 initial.init(cpu.m);cpu.start(entry,regs);
 scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs});
 const step=()=>{instructions++;return scheduler.step();};
 for(let i=0;i<5+padSteps;i++){eq(step().kind,'instruction');eq(resets,0);}
 eq(cpu.clock(),serviceStart,'clock');eq(cpu.state().pc,storePC);
 const armed=initial.snapshot().cop;eq(initial.snapshot().configuration.rate,rate);eq(armed.armed,true);eq(armed.deadline,interval);eq(armed.event,null);
 let r=step();
 if(delta===-1){
  eq(r.kind,'instruction');eq(cpu.clock(),serviceEnd,'clock');eq(resets,0);
  const s=initial.snapshot().cop;eq(s.services,[serviceEnd]);eq(s.deadline,due);eq(s.event,null);eq(s.armed,false);
  eq(step().kind,'instruction');eq(cpu.getPowerMode(),'wait');eq(cpu.clock(),serviceEnd+12,'clock');
  const n=due-1-cpu.clock();eq(scheduler.advanceMaskedWait(n),{kind:'wait',cycles:n});waitCycles+=n;
  eq(resets,0);eq(cpu.clock(),due-1,'clock');r=scheduler.advanceMaskedWait(8);waitCycles++;
 }
 eq(writeRecords,[{value:85,at:8},{value:170,at:serviceStart}]);
 eq(r.kind,'reset');eq(r.event,{cause:'cop',at:due,observed:cut});eq(r.cut,cut);eq(r.absolute,cut);
 eq(resets,1);eq(irqs,0);eq(epochCount,2);eq(cpu.clock(),3,'clock');eq(cpu.state().pc,0x9000);
 const old=r.old.snapshot(),fresh=active().snapshot();
 eq(old.retired,true);eq(old.cop,preReset.cop);eq(old.cop.queued,null);eq(old.cop.services,delta===-1?[serviceEnd]:[]);
 eq(old.configuration.rate,rate);eq(old.cop.deadline,due);eq(old.cop.armed,delta!==-1);eq(old.bytes,seed);
 eq(fresh.configuration.rate,0);eq(fresh.cop.deadline,32768+phase);eq(fresh.cop.services,[]);eq(fresh.cop.event,null);eq(fresh.bytes,seed);
 eq(scheduler.offset(),cut,'clock');guard(()=>r.old.admit(cpu),/inactive/);
 for(let i=0;i<2;i++)eq(step().kind,'instruction');
 eq(cpu.m[0x200],0x42);eq(cpu.clock(),9,'clock');eq(absolute,cut+9,'clock');eq(r.old.snapshot(),old);eq(resets,1);
 rows.push({rate,phase,delta,interval,loops,serviceStart,serviceEnd,due,cut,delay:cut-due,padSteps,instructions,waitCycles,elapsed:absolute,samples,resets,services:old.cop.services});
}
eq(rows.length,9);
console.log(JSON.stringify({status:'PASS',cases:rows.length,resets:rows.reduce((n,r)=>n+r.resets,0),instructions:rows.reduce((n,r)=>n+r.instructions,0),waitCycles:rows.reduce((n,r)=>n+r.waitCycles,0),elapsed:rows.reduce((n,r)=>n+r.elapsed,0),samples:rows.reduce((n,r)=>n+r.samples,0),counts,total:Object.values(counts).reduce((n,r)=>n+r,0),rows}));
