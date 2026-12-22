import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_epoch_requal_20261212.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,clock:0,guards:0},rows=[];
const eq=(k,a,b)=>{assert.deepEqual(a,b);counts[k]++;};const c=(...a)=>eq('state',...a);
const guard=(fn,re)=>{assert.throws(fn,re);counts.guards++;};
const seed=Uint8Array.from({length:512},(_,i)=>(93+17*i)&255),regs={a:0,b:0,x:0,y:0,sp:0x4ff,cc:0};
function build(phase,mode,service){const bytes=[],start=0x2000;let cycles=0;const emit=(n,...b)=>{bytes.push(...b);cycles+=n;},set=(p,v)=>{emit(2,0x86,v);emit(4,0xb7,p>>8,p&255);},pc=()=>start+bytes.length;
 emit(2,0x0f);set(0x1035,0);set(0x1039,0x80);set(0x1028,0x57);
 if(service){set(0x103a,0x55);set(0x103a,0xaa);}
 const serviced=service?cycles:0,deadline=32768+phase+serviced;
 set(0x1016,deadline>>8);set(0x1017,deadline&255);set(0x1022,128);
 while(cycles<deadline-64)emit(2,1);
 set(0x403,0);set(0x102a,0x61);set(0x1030,0x14);set(0x102d,12);emit(4,0xb6,0x10,0x2e);set(0x102f,0x71);
 const schedule=pc();if(mode==='wait')emit(12,0x3e);else{emit(2,0x0e);while(cycles<=deadline+2)emit(2,1);}
 emit(1,1);return {start,bytes,deadline,serviced,schedule};}
const fresh=[0x86,0x54,0xb7,0x10,0x28,0x86,0,0xb7,4,3,0x86,0x62,0xb7,0x10,0x2a,...Array(8).fill(1),0x86,4,0xb7,4,3,0xb6,0x10,0x29,0xb7,2,0,0xb6,0x10,0x2a,0xb7,2,1,0xb6,0xb6,0,0xb7,2,2,1];
let instructions=0,waitCycles=0,elapsed=0;
for(const baudPolicy of ['summary','retain'])for(const mode of ['running','wait'])for(const service of [false,true])for(const phase of [0,1]){
 const p=build(phase,mode,service),completed=phase===0;
 const make=storage=>attachUnifiedOc1Admission(createUnifiedEpoch({configSeed:1,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[0x19],link:[]},readyScripts:[]},storage));
 const initial=make();let scheduler=null,absolute=0,resetCallbacks=0,irqCallbacks=0;
 const active=()=>scheduler?scheduler.current():initial;
 const cpu=machine({cpuOnly:true,chunks:[{start:p.start,bytes:p.bytes},{start:0x9000,bytes:fresh},{start:0xa000,bytes:[1]},{start:0xfffa,bytes:[0x90,0]},{start:0xffe8,bytes:[0xa0,0]}]},{read:(a,m)=>active().read(a,m),write:(a,v,m)=>active().write(a,v,m),afterCycles(m,end,cost,ev){active().afterCycles(m,end,cost,ev);const s=active().snapshot(),r=s.router.peripheral;eq('clock',[s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end));eq('clock',(scheduler?.offset()??0)+end,absolute+cost);absolute+=cost;if(ev.kind==='cpuReset')resetCallbacks++;if(ev.kind==='irq')irqCallbacks++;}});
 initial.init(cpu.m);cpu.start(p.start,regs);scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs,interruptionOutcome:0x33});
 let result;while(cpu.state().pc!==p.schedule){result=scheduler.step();c(result.kind,'instruction');instructions++;}
 const before=active().snapshot();c(before.cop.deadline,p.deadline);c(before.cop.services,service?[p.serviced]:[]);c(before.cop.event,null);c(before.router.peripheral.spi.transport.busy,true);c(before.router.peripheral.sci.tx.active.kind,'preamble');c(before.router.peripheral.adc.ready,false);
 active().schedule({offset:0,duration:completed?1:1000,outcome:0x42});
 while(!result||result.kind!=='reset'){
  if(cpu.getPowerMode()==='wait'){const now=cpu.clock();result=scheduler.advanceMaskedWait(1000);waitCycles+=result.kind==='reset'?result.cut-now:result.cycles;}
  else{result=scheduler.step();instructions++;}
 }
 const old=result.old,retired=old.snapshot();c(result.event,{cause:'cop',at:p.deadline,observed:result.cut});c(result.cut,p.deadline+(mode==='running'&&phase===1?1:0));c(result.flags&128,128);c(result.mask,128);c(result.cc&16,mode==='wait'?16:0);c(irqCallbacks,0);c(resetCallbacks,1);c(cpu.state().pc,0x9000);c(cpu.clock(),3);c(cpu.getPowerMode(),'running');c(cpu.m[0x1023],0);c(active().snapshot().storage.map.mask,31);c(active().snapshot().cop.event,null);c(active().snapshot().router.peripheral.spi.transport.receive,null);c(active().snapshot().router.peripheral.sci.tx.active,null);c(active().snapshot().router.peripheral.adc.configured,false);c(retired.router.peripheral.spi.transport.busy,true);c(retired.router.peripheral.sci.tx.active.kind,'preamble');c(retired.storage.pending!==null,!completed);guard(()=>old.admit(cpu),/inactive/);guard(()=>old.afterCycles(cpu.m,0,0,{}),/inactive/);
 while(cpu.state().pc!==0x9000+fresh.length-1){c(scheduler.step().kind,'instruction');instructions++;}
 const expected=seed.slice();expected[0]=completed?0x42:0x33;c(active().snapshot().bytes,expected);c(Array.from(cpu.m.slice(0x200,0x203)),[128,25,expected[0]]);c(old.snapshot(),retired);c(absolute,result.cut+cpu.clock());c(resetCallbacks,1);c(irqCallbacks,0);elapsed+=absolute;rows.push({baudPolicy,mode,service,phase,deadline:p.deadline,cut:result.cut,absolute});
}
console.log(JSON.stringify({cases:rows.length,resets:rows.length,instructions,waitCycles,elapsed,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
