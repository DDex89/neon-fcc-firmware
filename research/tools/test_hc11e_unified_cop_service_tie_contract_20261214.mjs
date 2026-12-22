// Offline fixture composition: actual configuration, event source and scheduler.
// CPU, router and storage are test doubles; no target ROM or hardware.
import assert from 'node:assert/strict';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {createUnifiedCopScheduler} from './hc11e_unified_cop_scheduler_20261212.mjs';
const counts={state:0,guard:0},rows=[];
const eq=(a,b)=>{assert.deepEqual(a,b);counts.state++;};
const guard=(f,re)=>{assert.throws(f,re);counts.guard++;};
for(const rate of [0,1,2,3])for(const phase of [0,32767])for(const delta of [-1,0,1]){
 const interval=[32768,131072,524288,2097152][rate]+phase;
 const m=new Uint8Array(65536),storage={token:42};
 let time=0,absolute=0,mode='running',resets=0,epochs=0,admissions=0,ticks=0,action=null,preReset=null,scheduler,initial;
 const active=()=>scheduler?scheduler.current():initial;
 function make(saved=storage){
  let now=0,retired=false;epochs++;
  const base={snapshot:()=>({adc:{configured:false,ready:false}}),read:()=>undefined,write:()=>false,
   afterCycles(_m,end,cost){eq(retired,false);eq(end-now,cost);now=end;},supplyAdcReadiness(){throw Error('unexpected ADC');}};
  const dev=attachOptionConfig(base,{configSeed:1,eHz:2000000,phaseOffset:phase});
  const live=()=>{if(retired)throw Error('inactive epoch');};
  const epoch={init(){live();},write(p,v){live();return dev.write(p,v,m);},advance(end,cost){live();dev.afterCycles(m,end,cost,{});},
   admit(){live();admissions++;return null;},restart(outcome){live();eq(outcome,undefined);preReset=epoch.snapshot();retired=true;return saved;},
   snapshot(){return {retired,router:{now},configuration:dev.configuration(),cop:dev.cop(),storage:{pending:null,token:saved.token}};}};
  return epoch;
 }
 function advance(n){time+=n;absolute+=n;active().advance(time,n);}
 const cpu={m,clock:()=>time,getPowerMode:()=>mode,state:()=>({cc:16}),advanceWait:advance,
  tick(){ticks++;const a=action;action=null;eq(active().write(a.p,a.v),true);advance(a.cost);},
  resetCPU(cause){eq(cause,'cop');resets++;time=0;mode='running';advance(3);}};
 initial=make();initial.init();scheduler=createUnifiedCopScheduler({cpu,initialEpoch:initial,makeEpoch:make});
 const instruction=(p,v,cost)=>{action={p,v,cost};return scheduler.step();};
 eq(instruction(0x1039,rate,6),{kind:'instruction',vector:null});
 eq(instruction(0x103a,0x55,6),{kind:'instruction',vector:null});
 eq(time,12);eq(initial.snapshot().cop.armed,true);eq(initial.snapshot().cop.deadline,interval);
 const serviceEnd=interval+delta,serviceStart=serviceEnd-4;
 mode='wait';eq(scheduler.advanceMaskedWait(serviceStart-time),{kind:'wait',cycles:serviceStart-12});
 eq(time,serviceStart);eq(resets,0);eq(initial.snapshot().cop.event,null);
 mode='running';let r=instruction(0x103a,0xaa,4);
 if(delta===-1){
  eq(r,{kind:'instruction',vector:null});eq(time,serviceEnd);eq(resets,0);
  eq(initial.snapshot().cop.services,[serviceEnd]);eq(initial.snapshot().cop.deadline,serviceEnd+interval);
  eq(initial.snapshot().cop.armed,false);eq(initial.snapshot().cop.event,null);
  mode='wait';eq(scheduler.advanceMaskedWait(interval-1),{kind:'wait',cycles:interval-1});
  eq(time,serviceEnd+interval-1);eq(resets,0);r=scheduler.advanceMaskedWait(8);
 }
 const due=delta===-1?serviceEnd+interval:interval;
 const cut=delta===-1?due:serviceEnd;
 eq(r.kind,'reset');eq(r.event,{cause:'cop',at:due,observed:cut});eq(r.cut,cut);eq(r.absolute,cut);
 eq(resets,1);eq(epochs,2);eq(ticks,3);eq(admissions,3);eq(time,3);eq(absolute,cut+3);eq(scheduler.offset(),cut);
 const old=r.old.snapshot(),fresh=active().snapshot();
 eq(old.retired,true);eq(old.cop,preReset.cop);eq(old.cop.queued,null);eq(old.cop.services,delta===-1?[serviceEnd]:[]);
 eq(old.cop.deadline,due);eq(old.cop.armed,delta!==-1);eq(fresh.configuration.rate,0);eq(fresh.cop.event,null);eq(fresh.cop.deadline,32768+phase);eq(fresh.storage.token,42);
 guard(()=>r.old.advance(0,0),/inactive/);eq(r.old.snapshot(),old);
 rows.push({rate,phase,delta,interval,serviceStart,serviceEnd,due,cut,elapsed:absolute,services:old.cop.services,resets,ticks,admissions});
}
eq(rows.length,24);
console.log(JSON.stringify({status:'PASS',scope:'fixture composition with test doubles',cases:rows.length,resets:rows.reduce((s,r)=>s+r.resets,0),ticks:rows.reduce((s,r)=>s+r.ticks,0),elapsed:rows.reduce((s,r)=>s+r.elapsed,0),counts,total:counts.state+counts.guard,rows}));
