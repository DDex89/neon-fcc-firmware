// Group06: synthetic ADC completion vs COP deadline and host observation.
// Only generated instruction chunks; no physical or stock-ROM qualification.
import assert from 'node:assert/strict';
import {machine} from './verify_fcc_binary_isr.mjs';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
import {attachUnifiedOc1Admission} from './hc11e_unified_oc1_admission_20261212.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,clock:0,guard:0},rows=[];
const eq=(a,b,k='state')=>{assert.deepEqual(a,b);counts[k]++;};
const guard=(fn,re)=>{assert.throws(fn,re);counts.guard++;};
const seed=new Uint8Array(512),regs={a:0,b:0,x:0,y:0,sp:0x4ff,cc:16};
const data=(epoch,mux)=>Array.from({length:8},(_,i)=>epoch*64+mux*8+i+1);
function program(){const bytes=[];let cycles=0;return {bytes,get cycles(){return cycles;},emit(n,...v){bytes.push(...v);cycles+=n;},set(p,v){this.emit(2,0x86,v);this.emit(4,0xb7,p>>8,p&255);},nop(n){for(let i=0;i<n;i++)this.emit(2,1);},copy(p,q){this.emit(4,0xb6,p>>8,p&255);this.emit(4,0xb7,q>>8,q&255);}};}
let instructions=0,waitCycles=0,elapsed=0;
for(const baudPolicy of ['summary','retain'])for(const mode of ['running-exact','running-late','wait'])for(const phase of [0,1])for(const delta of [-1,0,1]){
 const deadline=32768+phase,p=program(),fresh=program(),calls=[];
 p.set(0x1039,128);p.set(0x400,1);
 const finish=deadline+delta,retire=finish-129,lag=mode==='running-late'?1:0,expectedCut=deadline+lag;
 // INX contributes three modeled E cycles to select an odd boundary.
 if((retire-6-p.cycles)%2!==0)p.emit(3,0x08);
 while(p.cycles<retire-6)p.nop(1);
 eq(p.cycles,retire-6);
 const firstAt=p.cycles+2;p.set(0x1030,20);const firstRetire=p.cycles;
 eq(firstRetire,retire);
 if(mode==='wait')p.emit(12,0x3e);
 else {if((expectedCut-p.cycles)%2!==0)p.emit(3,0x08);while(p.cycles<=expectedCut+2)p.nop(1);}
 const complete=finish<=expectedCut;
 const observed=complete?(mode==='wait'?finish:finish+((expectedCut-finish)%2)):null;
 fresh.set(0x1039,128);fresh.nop(100);fresh.set(0x400,2);
 const secondAt=3+fresh.cycles+2;fresh.set(0x1030,20);fresh.nop(65);
 for(let i=0;i<5;i++)fresh.copy(0x1030+i,0x0200+i);
 const stop=0x9000+fresh.bytes.length;fresh.nop(1);
 let epochNumber=0;
 const make=storage=>{const id=++epochNumber;return attachUnifiedOc1Admission(createUnifiedEpoch({configSeed:1,eHz:2000000,phaseOffset:phase,eeprom:seed,priorBaud:3,priorDivider:0,baudPolicy,sample:85,replies:{driver:[],link:[]},readyScripts:[],adcProvider:q=>{calls.push({epoch:id,...q});return data(id,q.mux);}},storage));};
 const initial=make();let scheduler=null,absolute=0,resetCallbacks=0,preReset=null;
 const active=()=>scheduler?scheduler.current():initial;
 const cpu=machine({cpuOnly:true,chunks:[{start:0x2000,bytes:p.bytes},{start:0x9000,bytes:fresh.bytes},{start:0xfffa,bytes:[0x90,0]}]},{read:(a,m)=>active().read(a,m),write:(a,v,m)=>active().write(a,v,m),afterCycles(m,end,cost,ev){active().afterCycles(m,end,cost,ev);const s=active().snapshot(),r=s.router.peripheral;eq([s.router.now,r.timer.clock,r.spi.transport.now,r.sci.now,r.sci.tx.now,r.sci.rx.now,s.configuration.now,s.cop.now,s.storage.now,s.storage.map.now],Array(10).fill(end),'clock');eq((scheduler?.offset()??0)+end,absolute+cost,'clock');absolute+=cost;if(s.cop.event&&s.cop.event.cause==='cop'){eq(preReset,null);preReset={clock:end,adc:r.adc,bytes:Array.from(m.slice(0x1030,0x1035))};}if(ev.kind==='cpuReset')resetCallbacks++;}});
 initial.init(cpu.m);cpu.start(0x2000,regs);
 scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make,resetSeed:regs});
 let result;
 for(let limit=0;limit<17000;limit++){if(cpu.getPowerMode()==='wait'){const now=cpu.clock();result=scheduler.advanceMaskedWait(now<deadline-1?deadline-1-now:1);waitCycles+=result.kind==='reset'?result.cut-now:result.cycles;}else{result=scheduler.step();instructions++;}if(result.kind==='reset')break;eq(result.kind==='instruction'||result.kind==='wait',true);}
 eq(result?.kind,'reset');eq(resetCallbacks,1);eq(epochNumber,2);
 eq(result.event,{cause:'cop',at:deadline,observed:result.cut});
 eq(result.cut,expectedCut);eq(result.absolute,expectedCut);eq(preReset.clock,expectedCut);
 eq(cpu.state().pc,0x9000);eq(cpu.clock(),3);
 const old=result.old,retired=old.snapshot(),oldAdc=retired.router.peripheral.adc;
 eq(retired.retired,true);eq(oldAdc.input.generation,1);eq(oldAdc.input.captures.length,1);
 eq(oldAdc.input.captures[0].channels,data(1,1));eq(oldAdc.input.captures[0].at,firstAt);
 const done=Math.min(4,Math.floor((result.cut-firstRetire-1)/32));
 eq(oldAdc.ready,complete);eq(oldAdc.input.conversions.length,complete?1:0);
 eq(done,complete?4:3);eq(preReset.adc,oldAdc);
 const oldValues=data(1,1).slice(4);
 eq(preReset.bytes,[complete?148:20,...oldValues.slice(0,done),...Array(4-done).fill(0)]);
 if(!complete){eq(oldAdc.input.pending.done,3);eq(oldAdc.input.pending.start,firstRetire+1);}
 else {eq(oldAdc.input.pending,null);eq(oldAdc.input.conversions[0],{control:20,mux:1,start:firstRetire+1,finish,observed});}
 eq(oldAdc.input.aborts,[]);
 const next=active().snapshot(),adc=next.router.peripheral.adc;
 eq(adc.configured,false);eq(adc.ready,false);eq(adc.input.generation,0);
 eq(adc.input.captures,[]);eq(adc.input.conversions,[]);eq(adc.input.pending,null);
 eq(Array.from(cpu.m.slice(0x1030,0x1035)),[0,0,0,0,0]);
 const mem=cpu.m.slice();guard(()=>old.read(0x1031,cpu.m),/inactive/);guard(()=>old.afterCycles(cpu.m,0,0,{}),/inactive/);guard(()=>active().read(0x1031,cpu.m),/settled E-clock/);eq(cpu.m,mem);eq(active().snapshot(),next);
 for(let limit=0;cpu.state().pc!==stop&&limit<400;limit++){eq(scheduler.step().kind,'instruction');instructions++;}
 eq(cpu.state().pc,stop);eq(cpu.clock(),3+fresh.cycles-2,'clock');
 const after=active().snapshot().router.peripheral.adc;
 eq(after.input.generation,1);eq(after.input.captures.length,1);eq(after.input.captures[0].channels,data(2,2));
 eq(after.input.conversions.length,1);eq(after.ready,true);eq(after.input.aborts,[]);
 eq(calls,[{epoch:1,generation:1,control:20,mux:1,at:firstAt},{epoch:2,generation:1,control:20,mux:2,at:secondAt}]);
 eq(Array.from(cpu.m.slice(0x0200,0x0205)),[148,...data(2,2).slice(4)]);
 eq(old.snapshot(),retired);eq(resetCallbacks,1);eq(absolute,result.cut+cpu.clock(),'clock');
 elapsed+=absolute;rows.push({baudPolicy,mode,phase,delta,deadline,finish,cut:result.cut,observed,oldDone:done,oldReady:complete,preReset:preReset.bytes,firstAt,secondAt,absolute,adc:Array.from(cpu.m.slice(0x0201,0x0205))});
}
eq(rows.length,36);eq(rows.filter(r=>r.oldReady).length,28);eq(rows.filter(r=>r.delta===1&&r.oldReady).length,4);
console.log(JSON.stringify({status:'PASS',cases:rows.length,resets:rows.length,instructions,waitCycles,elapsed,captures:rows.length*2,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
